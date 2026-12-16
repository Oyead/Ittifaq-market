from django.db import models
from django.db.models import Q

from .order import Order


class Payment(models.Model):
    class Type(models.TextChoices):
        PAYMENT = "payment", "Payment"
        REFUND = "refund", "Refund"

    class Method(models.TextChoices):
        CARD = "card", "Card"
        BANK_TRANSFER = "bank_transfer", "Bank transfer"
        CASH = "cash", "Cash"
        WALLET = "wallet", "Wallet"

    class Status(models.TextChoices):
        PENDING = "pending", "Pending"
        AUTHORIZED = "authorized", "Authorized"
        CAPTURED = "captured", "Captured"
        FAILED = "failed", "Failed"
        REFUNDED = "refunded", "Refunded"

    id = models.BigAutoField(primary_key=True)
    order = models.ForeignKey(
        Order,
        db_column="order_id",
        on_delete=models.RESTRICT,
        db_index=False,
    )
    type = models.TextField(choices=Type.choices)
    method = models.TextField(choices=Method.choices, null=True, blank=True)
    price = models.DecimalField(max_digits=12, decimal_places=2)
    status = models.TextField(choices=Status.choices, default=Status.PENDING)
    provider = models.TextField(null=True, blank=True)
    provider_ref = models.TextField(null=True, blank=True)
    currency = models.CharField(max_length=3, default="EGP")
    idempotency_key = models.CharField(max_length=128, unique=True, null=True, blank=True)
    refund_of = models.ForeignKey(
        "self",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="refunds",
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "payments"
        constraints = [
            models.CheckConstraint(
                condition=Q(price__gt=0), name="payments_price_positive"
            ),
            models.CheckConstraint(
                condition=Q(type__in=["payment", "refund"]), name="payments_type_valid"
            ),
            models.CheckConstraint(
                condition=Q(method__isnull=True)
                | Q(method__in=["card", "bank_transfer", "cash", "wallet"]),
                name="payments_method_valid",
            ),
            models.CheckConstraint(
                condition=Q(
                    status__in=[
                        "pending",
                        "authorized",
                        "captured",
                        "failed",
                        "refunded",
                    ]
                ),
                name="payments_status_valid",
            ),
        ]
        indexes = [
            models.Index(fields=["order"], name="idx_payments_order_id"),
            models.Index(
                fields=["provider", "provider_ref"], name="idx_payments_provider_ref"
            ),
        ]
