from django.conf import settings
from django.db import models


class AuditEvent(models.Model):
    id = models.BigAutoField(primary_key=True)
    actor = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="audit_events",
    )
    action = models.CharField(max_length=64, db_index=True)
    target_type = models.CharField(max_length=64, blank=True)
    target_id = models.CharField(max_length=64, blank=True)
    metadata = models.JSONField(default=dict, blank=True)
    ip_address = models.GenericIPAddressField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "audit_events"
        indexes = [
            models.Index(fields=["actor", "-created_at"], name="idx_audit_events_actor_created"),
            models.Index(fields=["action", "-created_at"], name="idx_audit_action_created"),
            models.Index(
                fields=["target_type", "target_id"], name="idx_audit_target"
            ),
        ]

    def __str__(self):
        return f"{self.action}:{self.target_type}:{self.target_id}"
