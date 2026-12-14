from __future__ import annotations

from django.db import IntegrityError, transaction
from django.db.models import Count, IntegerField, OuterRef, Q, Subquery, Value
from django.db.models.functions import Coalesce
from django.utils import timezone

from marketplace.models import (
    AuditEvent,
    Block,
    Conversation,
    ConversationRead,
    Listing,
    Message,
    Report,
    User,
)


class ChatError(ValueError):
    pass


class ChatPermissionError(PermissionError):
    pass


def _is_participant(conversation: Conversation, user_id: int) -> bool:
    return user_id in (conversation.buyer_id, conversation.seller_id)


def assert_participant(conversation: Conversation, user) -> None:
    if not user or not user.is_authenticated or not _is_participant(conversation, user.pk):
        raise ChatPermissionError("You are not part of this conversation.")


def is_blocked_between(user_id: int, other_user_id: int) -> bool:
    return Block.objects.filter(
        Q(blocker_id=user_id, blocked_id=other_user_id)
        | Q(blocker_id=other_user_id, blocked_id=user_id)
    ).exists()


def assert_not_blocked(user_id: int, other_user_id: int) -> None:
    if is_blocked_between(user_id, other_user_id):
        raise ChatPermissionError("This conversation is not available.")


def get_or_create_conversation(*, listing: Listing, buyer: User) -> tuple[Conversation, bool]:
    if listing.seller_id == buyer.pk:
        raise ChatError("You cannot contact yourself.")
    if listing.status != Listing.Status.ACTIVE:
        raise ChatError("Listing is not available.")
    assert_not_blocked(buyer.pk, listing.seller_id)

    conversation = Conversation.objects.filter(listing=listing, buyer=buyer).first()
    if conversation:
        return conversation, False

    try:
        with transaction.atomic():
            conversation = Conversation.objects.create(
                listing=listing,
                buyer=buyer,
                seller_id=listing.seller_id,
            )
    except IntegrityError:
        conversation = Conversation.objects.get(listing=listing, buyer=buyer)
        return conversation, False

    AuditEvent.objects.create(
        actor=buyer,
        action="conversation.create",
        target_type="conversation",
        target_id=str(conversation.pk),
        metadata={"listing_id": listing.listing_id, "seller_id": listing.seller_id},
    )
    return conversation, True


def _other_user_id(conversation: Conversation, user_id: int) -> int:
    return conversation.seller_id if conversation.buyer_id == user_id else conversation.buyer_id


def send_message(
    *,
    conversation: Conversation,
    sender: User,
    body: str,
    client_msg_id=None,
    message_type: str = Message.Type.TEXT,
) -> tuple[Message, bool]:
    assert_participant(conversation, sender)
    recipient_id = _other_user_id(conversation, sender.pk)
    assert_not_blocked(sender.pk, recipient_id)

    if message_type != Message.Type.TEXT:
        raise ChatError("Only text messages are supported right now.")
    text = (body or "").strip()
    if not text:
        raise ChatError("Message cannot be empty.")
    if len(text) > 2000:
        raise ChatError("Message is too long.")

    if client_msg_id:
        existing = Message.objects.filter(
            conversation=conversation,
            sender=sender,
            client_msg_id=client_msg_id,
        ).first()
        if existing:
            return existing, False

    now = timezone.now()
    try:
        with transaction.atomic():
            message = Message.objects.create(
                conversation=conversation,
                sender=sender,
                type=Message.Type.TEXT,
                body=text,
                client_msg_id=client_msg_id or None,
            )
            Conversation.objects.filter(pk=conversation.pk).update(
                last_message_at=now,
                updated_at=now,
            )
    except IntegrityError:
        if client_msg_id:
            existing = Message.objects.filter(
                conversation=conversation,
                sender=sender,
                client_msg_id=client_msg_id,
            ).first()
            if existing:
                return existing, False
        raise

    conversation.last_message_at = now
    return message, True


def mark_conversation_read(*, conversation: Conversation, user: User, last_read_message_id=None) -> int:
    assert_participant(conversation, user)

    qs = Message.objects.filter(conversation=conversation).exclude(sender_id=user.pk)
    if last_read_message_id:
        try:
            target_id = int(last_read_message_id)
        except (TypeError, ValueError) as exc:
            raise ChatError("Invalid message id.") from exc
        target = qs.filter(message_id=target_id).first()
        if target is None:
            raise ChatError("Message not found in this conversation.")
    else:
        target = qs.order_by("-created_at", "-message_id").first()

    if target is None:
        return 0

    now = timezone.now()
    read, _ = ConversationRead.objects.get_or_create(
        conversation=conversation,
        user=user,
        defaults={"last_read_message": target, "last_read_at": now},
    )
    if read.last_read_message_id and read.last_read_message_id >= target.message_id:
        return 0
    read.last_read_message = target
    read.last_read_at = now
    read.save(update_fields=["last_read_message", "last_read_at"])
    return 1


def mark_all_read(*, user: User) -> int:
    # Mark each conversation at its latest incoming message.
    conversations = Conversation.objects.filter(Q(buyer=user) | Q(seller=user))
    updated = 0
    for conversation in conversations:
        updated += mark_conversation_read(conversation=conversation, user=user)
    return updated


def unread_count_for_user(user: User) -> int:
    reads = ConversationRead.objects.filter(
        conversation=OuterRef("conversation_id"),
        user=user,
    ).values("last_read_message_id")[:1]
    return (
        Message.objects.filter(
            Q(conversation__buyer=user) | Q(conversation__seller=user),
        )
        .exclude(sender_id=user.pk)
        .annotate(
            last_read_id=Coalesce(Subquery(reads), Value(0), output_field=IntegerField())
        )
        .filter(message_id__gt=Coalesce(Subquery(reads), Value(0), output_field=IntegerField()))
        .count()
    )


def conversation_unread_count(conversation: Conversation, user: User) -> int:
    read = ConversationRead.objects.filter(conversation=conversation, user=user).first()
    qs = Message.objects.filter(conversation=conversation).exclude(sender_id=user.pk)
    if read and read.last_read_message_id:
        qs = qs.filter(message_id__gt=read.last_read_message_id)
    return qs.count()


def create_report(*, conversation: Conversation, reporter: User, message=None, reason: str, details: str = "") -> Report:
    assert_participant(conversation, reporter)
    reason = (reason or "").strip()
    if not reason:
        raise ChatError("Reason is required.")
    if len(reason) > 120:
        raise ChatError("Reason is too long.")
    details = (details or "").strip()
    if len(details) > 2000:
        raise ChatError("Details are too long.")

    snapshot = {}
    if message is not None:
        if message.conversation_id != conversation.conversation_id:
            raise ChatError("Message does not belong to this conversation.")
        snapshot = {
            "message_id": message.message_id,
            "sender_id": message.sender_id,
            "type": message.type,
            "body": message.body,
            "created_at": message.created_at.isoformat() if message.created_at else None,
        }

    report = Report.objects.create(
        reporter=reporter,
        conversation=conversation,
        message=message,
        reason=reason,
        details=details,
        message_snapshot=snapshot,
    )
    AuditEvent.objects.create(
        actor=reporter,
        action="conversation.report",
        target_type="conversation",
        target_id=str(conversation.pk),
        metadata={"report_id": report.report_id, "message_id": getattr(message, "message_id", None)},
    )
    return report
