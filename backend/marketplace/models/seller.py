from django.conf import settings
from django.db import models
from django.db.models import Q


class SellerProfile(models.Model):
    class Status(models.TextChoices):
        NONE = "none", "None"
        PENDING = "pending", "Pending"
        ACTIVE = "active", "Active"
        SUSPENDED = "suspended", "Suspended"
        REJECTED = "rejected", "Rejected"

    class Tier(models.TextChoices):
        NEW = "new", "New"
        VERIFIED = "verified", "Verified"
        ESTABLISHED = "established", "Established"
        TRUSTED = "trusted", "Trusted"

    class SellerType(models.TextChoices):
        INDIVIDUAL = "individual", "Individual"
        BUSINESS = "business", "Business"
        DEALER = "dealer", "Dealer"

    TIER_LIMITS = {
        Tier.NEW: 3,
        Tier.VERIFIED: 10,
        Tier.ESTABLISHED: 50,
        Tier.TRUSTED: 200,
    }

    user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="seller_profile",
    )
    status = models.CharField(max_length=16, choices=Status.choices, default=Status.NONE)
    tier = models.CharField(max_length=16, choices=Tier.choices, default=Tier.NEW)
    seller_type = models.CharField(
        max_length=16, choices=SellerType.choices, default=SellerType.INDIVIDUAL
    )
    id_verified = models.BooleanField(default=False)
    address_verified = models.BooleanField(default=False)
    payout_verified = models.BooleanField(default=False)
    manually_approved = models.BooleanField(default=False)
    business_name = models.TextField(blank=True)
    kyc_reference = models.CharField(max_length=128, blank=True)
    payout_provider = models.CharField(max_length=64, blank=True)
    payout_reference = models.CharField(max_length=128, blank=True)
    active_listing_limit = models.PositiveIntegerField(default=TIER_LIMITS[Tier.NEW])
    dispute_count = models.PositiveIntegerField(default=0)
    flag_count = models.PositiveIntegerField(default=0)
    approved_at = models.DateTimeField(null=True, blank=True)
    approved_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="approved_sellers",
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "seller_profiles"
        indexes = [
            models.Index(
                fields=["status"],
                condition=Q(status="pending"),
                name="idx_seller_profiles_status",
            ),
            models.Index(fields=["tier"], name="idx_seller_profiles_tier"),
        ]

    def __str__(self):
        return f"{self.user_id}:{self.tier}"

    def set_tier(self, tier):
        self.tier = tier
        self.active_listing_limit = self.TIER_LIMITS[tier]
        self.save(update_fields=["tier", "active_listing_limit", "updated_at"])
