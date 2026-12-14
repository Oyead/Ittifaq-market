import django.db.models.deletion
from django.conf import settings
from django.db import migrations, models
from django.db.models import Q


def backfill_conversations(apps, schema_editor):
    ListingInquiry = apps.get_model("marketplace", "ListingInquiry")
    Conversation = apps.get_model("marketplace", "Conversation")
    Message = apps.get_model("marketplace", "Message")
    ConversationRead = apps.get_model("marketplace", "ConversationRead")

    inquiries = (
        ListingInquiry.objects.select_related("listing")
        .order_by("created_at", "inquiry_id")
        .iterator(chunk_size=500)
    )

    conv_cache = {}
    last_incoming_read = {}  # (conversation_id, user_id) -> message_id

    for inquiry in inquiries:
        listing = inquiry.listing
        seller_id = listing.seller_id
        sender_id = inquiry.sender_id
        recipient_id = inquiry.recipient_id

        # Determine buyer (the non-seller participant). Skip rows we can't map.
        if sender_id and sender_id != seller_id:
            buyer_id = sender_id
        elif recipient_id and recipient_id != seller_id:
            buyer_id = recipient_id
        else:
            # Cannot determine buyer safely (e.g. self-message or missing users); skip.
            continue

        key = (listing.listing_id, buyer_id)
        conversation = conv_cache.get(key)
        if conversation is None:
            conversation, _ = Conversation.objects.get_or_create(
                listing_id=listing.listing_id,
                buyer_id=buyer_id,
                defaults={
                    "seller_id": seller_id,
                    "last_message_at": inquiry.created_at,
                },
            )
            # Heal denormalized seller if legacy data drifted.
            if conversation.seller_id != seller_id:
                conversation.seller_id = seller_id
                conversation.save(update_fields=["seller_id", "updated_at"])
            conv_cache[key] = conversation

        body = (inquiry.message or "").strip() or "(empty message)"
        msg_type = "text" if sender_id else "system"
        msg = Message.objects.create(
            conversation_id=conversation.conversation_id,
            sender_id=sender_id,
            type=msg_type,
            body=body,
            metadata={"legacy_inquiry_id": inquiry.inquiry_id, "legacy_sender_missing": sender_id is None},
        )
        # auto_now_add sets created_at on insert; preserve original timestamp.
        Message.objects.filter(pk=msg.pk).update(created_at=inquiry.created_at)
        msg.created_at = inquiry.created_at

        if conversation.last_message_at is None or inquiry.created_at >= conversation.last_message_at:
            conversation.last_message_at = inquiry.created_at
            conversation.save(update_fields=["last_message_at", "updated_at"])

        # Track last read incoming message per recipient.
        if recipient_id and inquiry.read_at is not None and recipient_id != sender_id:
            k = (conversation.conversation_id, recipient_id)
            prev = last_incoming_read.get(k)
            if prev is None or msg.message_id >= prev:
                last_incoming_read[k] = msg.message_id

    for (conversation_id, user_id), message_id in last_incoming_read.items():
        ConversationRead.objects.update_or_create(
            conversation_id=conversation_id,
            user_id=user_id,
            defaults={
                "last_read_message_id": message_id,
                "last_read_at": None,
            },
        )


def noop_reverse(apps, schema_editor):
    # Non-destructive reverse: keep data.
    pass


class Migration(migrations.Migration):

    dependencies = [
        ("marketplace", "0009_notification_listinginquiry_read_at_and_more"),
        migrations.swappable_dependency(settings.AUTH_USER_MODEL),
    ]

    operations = [
        migrations.CreateModel(
            name="Conversation",
            fields=[
                ("conversation_id", models.BigAutoField(primary_key=True, serialize=False)),
                ("last_message_at", models.DateTimeField(blank=True, null=True)),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                ("updated_at", models.DateTimeField(auto_now=True)),
                ("buyer", models.ForeignKey(db_column="buyer_id", db_index=False, on_delete=django.db.models.deletion.PROTECT, related_name="buyer_conversations", to=settings.AUTH_USER_MODEL)),
                ("listing", models.ForeignKey(db_column="listing_id", on_delete=django.db.models.deletion.PROTECT, related_name="conversations", to="marketplace.listing")),
                ("seller", models.ForeignKey(db_column="seller_id", db_index=False, on_delete=django.db.models.deletion.PROTECT, related_name="seller_conversations", to=settings.AUTH_USER_MODEL)),
            ],
            options={
                "db_table": "conversations",
            },
        ),
        migrations.CreateModel(
            name="Message",
            fields=[
                ("message_id", models.BigAutoField(primary_key=True, serialize=False)),
                ("type", models.CharField(choices=[("text", "Text"), ("image", "Image"), ("system", "System")], default="text", max_length=16)),
                ("body", models.TextField(blank=True, default="")),
                ("image_url", models.TextField(blank=True, default="")),
                ("metadata", models.JSONField(blank=True, default=dict)),
                ("client_msg_id", models.UUIDField(blank=True, null=True)),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                ("deleted_at", models.DateTimeField(blank=True, null=True)),
                ("conversation", models.ForeignKey(db_column="conversation_id", on_delete=django.db.models.deletion.CASCADE, related_name="messages", to="marketplace.conversation")),
                ("sender", models.ForeignKey(blank=True, db_column="sender_id", null=True, on_delete=django.db.models.deletion.SET_NULL, related_name="sent_messages", to=settings.AUTH_USER_MODEL)),
            ],
            options={
                "db_table": "conversation_messages",
            },
        ),
        migrations.CreateModel(
            name="ConversationRead",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("last_read_at", models.DateTimeField(blank=True, null=True)),
                ("conversation", models.ForeignKey(db_column="conversation_id", on_delete=django.db.models.deletion.CASCADE, related_name="reads", to="marketplace.conversation")),
                ("last_read_message", models.ForeignKey(blank=True, db_column="last_read_message_id", null=True, on_delete=django.db.models.deletion.SET_NULL, related_name="+", to="marketplace.message")),
                ("user", models.ForeignKey(db_column="user_id", on_delete=django.db.models.deletion.CASCADE, related_name="conversation_reads", to=settings.AUTH_USER_MODEL)),
            ],
            options={
                "db_table": "conversation_reads",
            },
        ),
        migrations.CreateModel(
            name="Block",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                ("blocked", models.ForeignKey(db_column="blocked_id", on_delete=django.db.models.deletion.CASCADE, related_name="blocks_received", to=settings.AUTH_USER_MODEL)),
                ("blocker", models.ForeignKey(db_column="blocker_id", on_delete=django.db.models.deletion.CASCADE, related_name="blocks_made", to=settings.AUTH_USER_MODEL)),
            ],
            options={
                "db_table": "user_blocks",
            },
        ),
        migrations.CreateModel(
            name="Report",
            fields=[
                ("report_id", models.BigAutoField(primary_key=True, serialize=False)),
                ("reason", models.CharField(max_length=120)),
                ("details", models.TextField(blank=True, default="")),
                ("status", models.CharField(choices=[("open", "Open"), ("reviewed", "Reviewed"), ("dismissed", "Dismissed")], default="open", max_length=20)),
                ("message_snapshot", models.JSONField(blank=True, default=dict)),
                ("reviewed_at", models.DateTimeField(blank=True, null=True)),
                ("resolution_note", models.TextField(blank=True, default="")),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                ("conversation", models.ForeignKey(db_column="conversation_id", on_delete=django.db.models.deletion.PROTECT, related_name="reports", to="marketplace.conversation")),
                ("message", models.ForeignKey(blank=True, db_column="message_id", null=True, on_delete=django.db.models.deletion.SET_NULL, related_name="reports", to="marketplace.message")),
                ("reporter", models.ForeignKey(blank=True, db_column="reporter_id", null=True, on_delete=django.db.models.deletion.SET_NULL, related_name="reports_made", to=settings.AUTH_USER_MODEL)),
                ("reviewed_by", models.ForeignKey(blank=True, db_column="reviewed_by_id", null=True, on_delete=django.db.models.deletion.SET_NULL, related_name="reports_reviewed", to=settings.AUTH_USER_MODEL)),
            ],
            options={
                "db_table": "message_reports",
            },
        ),
        migrations.AddConstraint(
            model_name="conversation",
            constraint=models.UniqueConstraint(fields=("listing", "buyer"), name="uniq_conversation_listing_buyer"),
        ),
        migrations.AddConstraint(
            model_name="conversation",
            constraint=models.CheckConstraint(condition=~Q(buyer=models.F("seller")), name="conversations_distinct_parties"),
        ),
        migrations.AddIndex(
            model_name="conversation",
            index=models.Index(fields=["buyer", "-last_message_at"], name="idx_conv_buyer_last"),
        ),
        migrations.AddIndex(
            model_name="conversation",
            index=models.Index(fields=["seller", "-last_message_at"], name="idx_conv_seller_last"),
        ),
        migrations.AddIndex(
            model_name="conversation",
            index=models.Index(fields=["listing", "-created_at"], name="idx_conv_listing_created"),
        ),
        migrations.AddConstraint(
            model_name="message",
            constraint=models.CheckConstraint(condition=Q(type__in=["text", "image", "system"]), name="messages_type_valid"),
        ),
        migrations.AddConstraint(
            model_name="message",
            constraint=models.CheckConstraint(condition=~Q(type="text") | (~Q(body="") & Q(body__isnull=False)), name="messages_text_has_body"),
        ),
        migrations.AddConstraint(
            model_name="message",
            constraint=models.CheckConstraint(condition=~Q(type="image") | (~Q(image_url="") & Q(image_url__isnull=False)), name="messages_image_has_url"),
        ),
        migrations.AddConstraint(
            model_name="message",
            constraint=models.CheckConstraint(condition=~Q(type="system") | Q(sender__isnull=True), name="messages_system_no_sender"),
        ),
        migrations.AddConstraint(
            model_name="message",
            constraint=models.CheckConstraint(condition=Q(type="system") | Q(sender__isnull=False), name="messages_user_has_sender"),
        ),
        migrations.AddConstraint(
            model_name="message",
            constraint=models.UniqueConstraint(condition=Q(client_msg_id__isnull=False), fields=("conversation", "sender", "client_msg_id"), name="uniq_message_client_id"),
        ),
        migrations.AddIndex(
            model_name="message",
            index=models.Index(fields=["conversation", "-created_at", "-message_id"], name="idx_msg_conv_created"),
        ),
        migrations.AddConstraint(
            model_name="conversationread",
            constraint=models.UniqueConstraint(fields=("conversation", "user"), name="uniq_conversation_read_user"),
        ),
        migrations.AddIndex(
            model_name="conversationread",
            index=models.Index(fields=["user", "conversation"], name="idx_conv_read_user"),
        ),
        migrations.AddConstraint(
            model_name="block",
            constraint=models.UniqueConstraint(fields=("blocker", "blocked"), name="uniq_user_block"),
        ),
        migrations.AddConstraint(
            model_name="block",
            constraint=models.CheckConstraint(condition=~Q(blocker=models.F("blocked")), name="blocks_distinct_users"),
        ),
        migrations.AddIndex(
            model_name="block",
            index=models.Index(fields=["blocked", "blocker"], name="idx_block_blocked"),
        ),
        migrations.AddConstraint(
            model_name="report",
            constraint=models.CheckConstraint(condition=Q(status__in=["open", "reviewed", "dismissed"]), name="reports_status_valid"),
        ),
        migrations.AddIndex(
            model_name="report",
            index=models.Index(fields=["status", "-created_at"], name="idx_report_status_created"),
        ),
        migrations.AddIndex(
            model_name="report",
            index=models.Index(fields=["conversation", "-created_at"], name="idx_report_conv_created"),
        ),
        migrations.AddIndex(
            model_name="report",
            index=models.Index(fields=["reporter", "-created_at"], name="idx_report_reporter_created"),
        ),
        migrations.RunPython(backfill_conversations, noop_reverse),
    ]
