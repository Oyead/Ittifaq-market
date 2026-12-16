from django.db import models
from django.db.models import Q

from .category import Category
from .image import StoredImage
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

    class ModerationStatus(models.TextChoices):
        AUTO_APPROVED = "auto_approved", "Auto approved"
        PENDING_REVIEW = "pending_review", "Pending review"
        HELD = "held", "Held"
        REJECTED = "rejected", "Rejected"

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
    title = models.TextField(blank=True, default="")
    slug = models.SlugField(max_length=160, unique=True, null=True, blank=True)
    description = models.TextField(null=True, blank=True)
    note = models.TextField(blank=True, default="")
    picture_url = models.TextField(null=True, blank=True)
    images = models.JSONField(default=list, blank=True)
    glyph = models.TextField(blank=True, default="collectible")
    tone = models.TextField(blank=True, default="clay")
    badge = models.TextField(blank=True, default="")
    condition_label = models.TextField(blank=True, default="")
    views = models.PositiveIntegerField(default=0)
    negotiable = models.BooleanField(default=False)
    delivery = models.TextField(blank=True, default="")
    specs = models.JSONField(default=list, blank=True)
    includes = models.JSONField(default=list, blank=True)
    status = models.TextField(choices=Status.choices, default=Status.ACTIVE)
    condition = models.TextField(choices=Condition.choices, null=True, blank=True)
    location = models.TextField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    expires_at = models.DateTimeField(null=True, blank=True)
    moderation_status = models.CharField(
        max_length=20,
        choices=ModerationStatus.choices,
        default=ModerationStatus.PENDING_REVIEW,
    )
    risk_score = models.PositiveSmallIntegerField(default=0)
    hold_reason = models.TextField(blank=True)
    published_at = models.DateTimeField(null=True, blank=True)
    moderated_by = models.ForeignKey(
        "marketplace.User",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="moderated_listings",
    )
    moderated_at = models.DateTimeField(null=True, blank=True)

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
            models.Index(
                fields=["category", "status", "-created_at"],
                name="idx_listings_category_id",
            ),
            models.Index(fields=["seller"], name="idx_listings_seller_id"),
            models.Index(
                fields=["status", "-created_at"], name="idx_listings_status_created_at"
            ),
            models.Index(
                fields=["expires_at"],
                condition=Q(status="active", expires_at__isnull=False),
                name="idx_listings_expires_at",
            ),
            models.Index(
                fields=["moderation_status", "-created_at"],
                condition=Q(moderation_status__in=["pending_review", "held"]),
                name="idx_listings_moderation_date",
            ),
        ]


class ListingImage(models.Model):
    listing = models.ForeignKey(
        Listing,
        db_column="listing_id",
        on_delete=models.CASCADE,
        related_name="listing_images",
    )
    image = models.ForeignKey(
        StoredImage,
        db_column="image_id",
        on_delete=models.PROTECT,
        related_name="listing_links",
    )
    position = models.PositiveSmallIntegerField(default=0)

    class Meta:
        db_table = "listing_images"
        ordering = ["position", "pk"]
        constraints = [
            models.UniqueConstraint(
                fields=["listing", "image"], name="uniq_listing_image"
            )
        ]
