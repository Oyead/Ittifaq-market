from django.db import models
from django.db.models import Q
from django.utils import timezone

from .user import User


class Role(models.TextChoices):
    BUYER = "buyer", "Buyer"
    SELLER = "seller", "Seller"
    MODERATOR = "moderator", "Moderator"
    SUPPORT = "support", "Support"
    FINANCE = "finance", "Finance"
    ADMIN = "admin", "Admin"
    SUPERADMIN = "superadmin", "Superadmin"
    SERVICE = "service", "Service"
    COMPLIANCE = "compliance", "Compliance"
    OPERATIONS = "operations", "Operations"
    ANALYST = "analyst", "Analyst"


STAFF_ROLES = frozenset(
    {
        Role.MODERATOR,
        Role.SUPPORT,
        Role.FINANCE,
        Role.ADMIN,
        Role.SUPERADMIN,
        Role.COMPLIANCE,
        Role.OPERATIONS,
        Role.ANALYST,
    }
)


class RoleAssignment(models.Model):
    id = models.BigAutoField(primary_key=True)
    user = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name="role_assignments",
    )
    role = models.CharField(max_length=32, choices=Role.choices)
    granted_by = models.ForeignKey(
        User,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="granted_roles",
    )
    granted_at = models.DateTimeField(auto_now_add=True)
    revoked_at = models.DateTimeField(null=True, blank=True)
    expires_at = models.DateTimeField(null=True, blank=True)
    reason = models.TextField(blank=True)

    class Meta:
        db_table = "role_assignments"
        constraints = [
            models.UniqueConstraint(
                fields=["user", "role"],
                condition=Q(revoked_at__isnull=True),
                name="role_assignments_active_unique",
            )
        ]
        indexes = [
            models.Index(fields=["role"], name="idx_role_assignments_role"),
        ]

    def __str__(self):
        return f"{self.user_id}:{self.role}"


def grant_role(user, role, granted_by=None, reason=""):
    assignment, _ = RoleAssignment.objects.get_or_create(
        user=user,
        role=role,
        revoked_at__isnull=True,
        defaults={
            "granted_by": granted_by,
            "reason": reason,
        },
    )
    return assignment


def revoke_role(user, role):
    return RoleAssignment.objects.filter(user=user, role=role, revoked_at__isnull=True).update(
        revoked_at=timezone.now()
    )
