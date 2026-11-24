from django.db import models
from django.db.models import F, Q

from .listing import Listing
from .user import User


class Order(models.Model):
    class Status(models.TextChoices):
        PENDING = "pending", "Pending"
        PAID = "paid", "Paid"
        FULFILLED = "fulfilled", "Fulfilled"
        COMPLETED = "completed", "Completed"
        CANCELLED = "cancelled", "Cancelled"
        REFUNDED = "refunded", "Refunded"

    class FulfillmentMethod(models.TextChoices):
        PICKUP = "pickup", "Pickup"
        DELIVERY = "delivery", "Delivery"
        SHIPPING = "shipping", "Shipping"

    order_id = models.BigAutoField(primary_key=True)
    listing = models.ForeignKey(
        Listing,
        db_column="listing_id",
        on_delete=models.RESTRICT,
        db_index=False,
    )
    price = models.DecimalField(max_digits=12, decimal_places=2)
    seller = models.ForeignKey(
        User,
        db_column="seller_id",
        on_delete=models.RESTRICT,
        related_name="sales",
        db_index=False,
    )
    buyer = models.ForeignKey(
        User,
        db_column="buyer_id",
        on_delete=models.RESTRICT,
        related_name="purchases",
        db_index=False,
    )
    status = models.TextField(choices=Status.choices, default=Status.PENDING)
    location = models.TextField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    completed_at = models.DateTimeField(null=True, blank=True)
    cancelled_at = models.DateTimeField(null=True, blank=True)
    fulfillment_method = models.TextField(
        choices=FulfillmentMethod.choices, null=True, blank=True
    )

    class Meta:
        db_table = "orders"
        constraints = [
            models.CheckConstraint(
                condition=Q(price__gte=0), name="orders_price_nonnegative"
            ),
            models.CheckConstraint(
                condition=Q(
                    status__in=[
                        "pending",
                        "paid",
                        "fulfilled",
                        "completed",
                        "cancelled",
                        "refunded",
                    ]
                ),
                name="orders_status_valid",
            ),
            models.CheckConstraint(
                condition=Q(fulfillment_method__isnull=True)
                | Q(fulfillment_method__in=["pickup", "delivery", "shipping"]),
                name="orders_fulfillment_valid",
            ),
            models.CheckConstraint(
                condition=~Q(buyer=F("seller")), name="orders_distinct_parties"
            ),
            models.CheckConstraint(
                condition=Q(completed_at__isnull=True) | Q(cancelled_at__isnull=True),
                name="orders_exclusive_terminal",
            ),
        ]
        indexes = [
            models.Index(fields=["listing"], name="idx_orders_listing_id"),
            models.Index(fields=["seller"], name="idx_orders_seller_id"),
            models.Index(fields=["buyer"], name="idx_orders_buyer_id"),
            models.Index(fields=["status"], name="idx_orders_status"),
        ]
