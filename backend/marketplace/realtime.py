from __future__ import annotations

import json
from urllib.parse import parse_qs

from asgiref.sync import async_to_sync
from channels.generic.websocket import JsonWebsocketConsumer
from channels.layers import get_channel_layer
from django.utils import timezone

from marketplace.auth.authentication import JWTAuthentication
from marketplace.services.chat_service import ChatError, ChatPermissionError, assert_participant, mark_conversation_read, send_message
from marketplace.services.notification_service import conversation_message_notification
from marketplace.models import Conversation


def user_group(user_id: int) -> str:
    return f"user_{user_id}"


def _get_token(scope) -> str | None:
    query = parse_qs((scope.get("query_string") or b"").decode("utf-8"))
    for key in ("token", "access", "access_token"):
        values = query.get(key)
        if values and values[0]:
            return values[0]
    # Optional fallback: Authorization header
    for name, value in scope.get("headers") or []:
        if name.lower() == b"authorization":
            raw = value.decode("utf-8", errors="ignore")
            if raw.lower().startswith("bearer "):
                return raw.split(" ", 1)[1].strip()
    return None


class ChatConsumer(JsonWebsocketConsumer):
    def connect(self):
        token = _get_token(self.scope)
        if not token:
            self.close(code=4401)
            return
        auth = JWTAuthentication()
        try:
            payload = auth._decode(token)
            user = auth._load_user(payload)
            if getattr(auth, "_check_session", None):
                # keep parity with API auth
                from django.conf import settings
                if getattr(settings, "JWT_CHECK_REVOCATION", True):
                    auth._check_session(payload)
        except Exception:
            self.close(code=4401)
            return

        self.user = user
        self.group_name = user_group(user.pk)
        async_to_sync(self.channel_layer.group_add)(self.group_name, self.channel_name)
        self.accept()
        self.send_json({"type": "ws.connected", "user_id": user.pk})

    def disconnect(self, close_code):
        group = getattr(self, "group_name", None)
        if group:
            async_to_sync(self.channel_layer.group_discard)(group, self.channel_name)

    def receive_json(self, content, **kwargs):
        msg_type = content.get("type")
        if msg_type == "ping":
            self.send_json({"type": "pong", "at": timezone.now().isoformat()})
            return

        if msg_type == "message.send":
            self._handle_send(content)
            return

        if msg_type == "conversation.read":
            self._handle_read(content)
            return

        self.send_json({"type": "error", "detail": "Unknown message type."})

    def _handle_send(self, content):
        conversation_id = content.get("conversation_id")
        body = content.get("body") or ""
        client_msg_id = content.get("client_msg_id")
        if not conversation_id:
            self.send_json({"type": "error", "detail": "conversation_id is required."})
            return
        conversation = Conversation.objects.select_related("listing", "buyer", "seller").filter(pk=conversation_id).first()
        if not conversation:
            self.send_json({"type": "error", "detail": "Conversation not found."})
            return
        try:
            message, created = send_message(
                conversation=conversation,
                sender=self.user,
                body=body,
                client_msg_id=client_msg_id,
            )
        except (ChatError, ChatPermissionError) as exc:
            self.send_json({"type": "error", "detail": str(exc), "client_msg_id": client_msg_id})
            return

        payload = {
            "type": "message.created",
            "conversation_id": conversation.conversation_id,
            "message": {
                "message_id": message.message_id,
                "conversation_id": conversation.conversation_id,
                "sender": message.sender_id,
                "sender_name": self.user.user_name,
                "type": message.type,
                "body": message.body,
                "client_msg_id": str(message.client_msg_id) if message.client_msg_id else None,
                "created_at": message.created_at.isoformat(),
            },
        }
        # Echo to sender and notify recipient.
        self.send_json({**payload, "client_msg_id": str(message.client_msg_id) if message.client_msg_id else None})
        recipient_id = conversation.seller_id if conversation.buyer_id == self.user.pk else conversation.buyer_id
        if created:
            recipient = conversation.seller if conversation.buyer_id == self.user.pk else conversation.buyer
            conversation_message_notification(message, recipient=recipient)
            publish_to_user(recipient_id, payload)

    def _handle_read(self, content):
        conversation_id = content.get("conversation_id")
        last_read_message_id = content.get("last_read_message_id")
        conversation = Conversation.objects.filter(pk=conversation_id).first()
        if not conversation:
            self.send_json({"type": "error", "detail": "Conversation not found."})
            return
        try:
            updated = mark_conversation_read(
                conversation=conversation,
                user=self.user,
                last_read_message_id=last_read_message_id,
            )
        except (ChatError, ChatPermissionError) as exc:
            self.send_json({"type": "error", "detail": str(exc)})
            return
        event = {
            "type": "conversation.read",
            "conversation_id": conversation.conversation_id,
            "user_id": self.user.pk,
            "last_read_message_id": last_read_message_id,
            "updated": updated,
        }
        self.send_json(event)
        other_id = conversation.seller_id if conversation.buyer_id == self.user.pk else conversation.buyer_id
        publish_to_user(other_id, event)

    def chat_event(self, event):
        # Generic group event forwarder.
        self.send_json(event["payload"])


def publish_to_user(user_id: int, payload: dict) -> None:
    channel_layer = get_channel_layer()
    if not channel_layer:
        return
    async_to_sync(channel_layer.group_send)(
        user_group(user_id),
        {"type": "chat.event", "payload": payload},
    )
