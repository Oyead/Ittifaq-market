from django.db import models
from django.db.models import Q

from .category import Category
from .user import User


class Listing(models.Model):
    class Status(models.TextChoices):
        ACTIVE = "active", "Active"
        SOLD = "sold", "Sold"
        EXPIRED = "expired", "Expired"
        DRAFT = "draft", "Draft"
        REMOVED = "removed", "Removed"

    class Condition(models.TextChoices):
        NEW = "new", "New"
        USED = "used", "Used"
        REFURBISHED = "refurbished", "Refurbished"

    listing_id = models.BigAutoField(primary_key=True)
    price = models.DecimalField(max_digits=12, decimal_places=2)
    category = models.ForeignKey(
        Category,
        db_column="category_id",
        on_delete=models.RESTRICT,
        db_index=False,
    )
    seller = models.ForeignKey(
        User,
        db_column="seller_id",
        on_delete=models.RESTRICT,
        related_name="listings",
        db_index=False,
    )
    description = models.TextField(null=True, blank=True)
    picture_url = models.TextField(null=True, blank=True)
    status = models.TextField(choices=Status.choices, default=Status.ACTIVE)
    condition = models.TextField(choices=Condition.choices, null=True, blank=True)
    location = models.TextField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    expires_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        db_table = "listings"
        constraints = [
            models.CheckConstraint(
                condition=Q(price__gte=0), name="listings_price_nonnegative"
            ),
            models.CheckConstraint(
                condition=Q(status__in=["active", "sold", "expired", "draft", "removed"]),
                name="listings_status_valid",
            ),
            models.CheckConstraint(
                condition=Q(condition__isnull=True)
                | Q(condition__in=["new", "used", "refurbished"]),
                name="listings_condition_valid",
            ),
        ]
        indexes = [
            models.Index(fields=["category"], name="idx_listings_category_id"),
            models.Index(fields=["seller"], name="idx_listings_seller_id"),
            models.Index(
                fields=["status", "-created_at"], name="idx_listings_status_created_at"
            ),
            models.Index(fields=["expires_at"], name="idx_listings_expires_at"),
        ]
