import uuid

from django.conf import settings
from django.db import models


class StoredImage(models.Model):
    class Status(models.TextChoices):
        PENDING = "pending", "Pending"
        READY = "ready", "Ready"

    image_id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    object_key = models.TextField(unique=True)
    mime_type = models.CharField(max_length=32)
    size_bytes = models.PositiveBigIntegerField(null=True, blank=True)
    width = models.PositiveIntegerField(null=True, blank=True)
    height = models.PositiveIntegerField(null=True, blank=True)
    status = models.CharField(
        max_length=10, choices=Status.choices, default=Status.READY
    )
    uploader = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        db_column="uploader_id",
        on_delete=models.SET_NULL,
        related_name="stored_images",
        null=True,
        blank=True,
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "stored_images"
        ordering = ["-created_at"]

    def __str__(self):
        return self.object_key
