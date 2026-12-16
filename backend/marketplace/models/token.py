import uuid

from django.conf import settings
from django.db import models
from django.db.models import Q


class RefreshTokenFamily(models.Model):
    class RevokedReason(models.TextChoices):
        ROTATED = "rotated", "Rotated"
        LOGOUT = "logout", "Logout"
        LOGOUT_ALL = "logout_all", "Logout all"
        REUSE_DETECTED = "reuse_detected", "Reuse detected"
        PASSWORD_CHANGED = "password_changed", "Password changed"
        SUSPENDED = "suspended", "Suspended"
        ADMIN = "admin", "Admin"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="refresh_families",
    )
    created_at = models.DateTimeField(auto_now_add=True)
    absolute_expires_at = models.DateTimeField()
    revoked_at = models.DateTimeField(null=True, blank=True)
    revoked_reason = models.CharField(
        max_length=32, choices=RevokedReason.choices, blank=True
    )

    class Meta:
        db_table = "refresh_token_families"
        indexes = [
            models.Index(
                fields=["user", "revoked_at"], name="idx_rtf_user_revoked"
            ),
            models.Index(
                fields=["absolute_expires_at"], name="idx_rtf_abs_expires"
            ),
        ]

    def __str__(self):
        return str(self.id)


class RefreshToken(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    family = models.ForeignKey(
        RefreshTokenFamily,
        on_delete=models.CASCADE,
        related_name="tokens",
    )
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="refresh_tokens",
    )
    token_hash = models.CharField(max_length=64, unique=True)
    expires_at = models.DateTimeField()
    revoked_at = models.DateTimeField(null=True, blank=True)
    revoked_reason = models.CharField(
        max_length=32, choices=RefreshTokenFamily.RevokedReason.choices, blank=True
    )
    replaced_by = models.ForeignKey(
        "self",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="replaced_tokens",
    )
    user_agent = models.TextField(blank=True)
    ip_address = models.GenericIPAddressField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "refresh_tokens"
        indexes = [
            models.Index(
                fields=["user", "revoked_at"], name="idx_rt_user_revoked"
            ),
            models.Index(
                fields=["family", "revoked_at"], name="idx_rt_family_revoked"
            ),
            models.Index(fields=["expires_at"], name="idx_refresh_tokens_expires"),
            models.Index(
                fields=["replaced_by"],
                condition=Q(replaced_by__isnull=False),
                name="idx_rt_replaced_by",
            ),
        ]

    def __str__(self):
        return f"{self.family_id}:{self.id}"
