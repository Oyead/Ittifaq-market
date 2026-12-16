from django.conf import settings
from django.db import models
from django.db.models import Q

from .listing import Listing


class Conversation(models.Model):
    conversation_id = models.BigAutoField(primary_key=True)
    listing = models.ForeignKey(
        Listing,
        on_delete=models.PROTECT,
        related_name="conversations",
        db_column="listing_id",
    )
    buyer = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        related_name="buyer_conversations",
        db_column="buyer_id",
        db_index=False,
    )
    seller = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        related_name="seller_conversations",
        db_column="seller_id",
        db_index=False,
    )
    last_message_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "conversations"
        constraints = [
            models.UniqueConstraint(
                fields=["listing", "buyer"], name="uniq_conversation_listing_buyer"
            ),
            models.CheckConstraint(
                condition=~Q(buyer=models.F("seller")),
                name="conversations_distinct_parties",
            ),
        ]
        indexes = [
            models.Index(fields=["buyer", "-last_message_at"], name="idx_conv_buyer_last"),
            models.Index(fields=["seller", "-last_message_at"], name="idx_conv_seller_last"),
            models.Index(fields=["listing", "-created_at"], name="idx_conv_listing_created"),
        ]

    def __str__(self):
        return f"Conversation {self.conversation_id} listing={self.listing_id}"


class Message(models.Model):
    class Type(models.TextChoices):
        TEXT = "text", "Text"
        IMAGE = "image", "Image"
        SYSTEM = "system", "System"

    message_id = models.BigAutoField(primary_key=True)
    conversation = models.ForeignKey(
        Conversation,
        on_delete=models.CASCADE,
        related_name="messages",
        db_column="conversation_id",
    )
    sender = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="sent_messages",
        db_column="sender_id",
    )
    type = models.CharField(max_length=16, choices=Type.choices, default=Type.TEXT)
    body = models.TextField(blank=True, default="")
    image_url = models.TextField(blank=True, default="")
    metadata = models.JSONField(default=dict, blank=True)
    client_msg_id = models.UUIDField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    deleted_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        db_table = "conversation_messages"
        constraints = [
            models.CheckConstraint(
                condition=Q(type__in=["text", "image", "system"]),
                name="messages_type_valid",
            ),
            models.CheckConstraint(
                condition=~Q(type="text") | (~Q(body="") & Q(body__isnull=False)),
                name="messages_text_has_body",
            ),
            models.CheckConstraint(
                condition=~Q(type="image") | (~Q(image_url="") & Q(image_url__isnull=False)),
                name="messages_image_has_url",
            ),
            models.CheckConstraint(
                condition=~Q(type="system") | Q(sender__isnull=True),
                name="messages_system_no_sender",
            ),
            models.CheckConstraint(
                condition=Q(type="system") | Q(sender__isnull=False),
                name="messages_user_has_sender",
            ),
            models.UniqueConstraint(
                fields=["conversation", "sender", "client_msg_id"],
                condition=Q(client_msg_id__isnull=False),
                name="uniq_message_client_id",
            ),
        ]
        indexes = [
            models.Index(
                fields=["conversation", "-created_at", "-message_id"],
                name="idx_msg_conv_created",
            ),
        ]

    def __str__(self):
        return f"Message {self.message_id} conv={self.conversation_id}"


class ConversationRead(models.Model):
    conversation = models.ForeignKey(
        Conversation,
        on_delete=models.CASCADE,
        related_name="reads",
        db_column="conversation_id",
    )
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="conversation_reads",
        db_column="user_id",
    )
    last_read_message = models.ForeignKey(
        Message,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="+",
        db_column="last_read_message_id",
    )
    last_read_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        db_table = "conversation_reads"
        constraints = [
            models.UniqueConstraint(
                fields=["conversation", "user"], name="uniq_conversation_read_user"
            ),
        ]
        indexes = [
            models.Index(fields=["user", "conversation"], name="idx_conv_read_user"),
        ]


class Block(models.Model):
    blocker = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="blocks_made",
        db_column="blocker_id",
    )
    blocked = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="blocks_received",
        db_column="blocked_id",
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "user_blocks"
        constraints = [
            models.UniqueConstraint(fields=["blocker", "blocked"], name="uniq_user_block"),
            models.CheckConstraint(
                condition=~Q(blocker=models.F("blocked")),
                name="blocks_distinct_users",
            ),
        ]
        indexes = [
            models.Index(fields=["blocked", "blocker"], name="idx_block_blocked"),
        ]


class Report(models.Model):
    class Status(models.TextChoices):
        OPEN = "open", "Open"
        REVIEWED = "reviewed", "Reviewed"
        DISMISSED = "dismissed", "Dismissed"

    report_id = models.BigAutoField(primary_key=True)
    reporter = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="reports_made",
        db_column="reporter_id",
    )
    conversation = models.ForeignKey(
        Conversation,
        on_delete=models.PROTECT,
        related_name="reports",
        db_column="conversation_id",
    )
    message = models.ForeignKey(
        Message,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="reports",
        db_column="message_id",
    )
    reason = models.CharField(max_length=120)
    details = models.TextField(blank=True, default="")
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.OPEN)
    message_snapshot = models.JSONField(default=dict, blank=True)
    reviewed_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="reports_reviewed",
        db_column="reviewed_by_id",
    )
    reviewed_at = models.DateTimeField(null=True, blank=True)
    resolution_note = models.TextField(blank=True, default="")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "message_reports"
        constraints = [
            models.CheckConstraint(
                condition=Q(status__in=["open", "reviewed", "dismissed"]),
                name="reports_status_valid",
            ),
        ]
        indexes = [
            models.Index(
                fields=["status", "-created_at"],
                condition=Q(status="open"),
                name="idx_report_status_created",
            ),
            models.Index(fields=["conversation", "-created_at"], name="idx_report_conv_created"),
            models.Index(fields=["reporter", "-created_at"], name="idx_report_reporter_created"),
        ]
