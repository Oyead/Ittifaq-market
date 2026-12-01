from marketplace.models import Order, Role, SellerProfile

TIER_ORDER = [
    SellerProfile.Tier.NEW,
    SellerProfile.Tier.VERIFIED,
    SellerProfile.Tier.ESTABLISHED,
    SellerProfile.Tier.TRUSTED,
]

PROMOTION_RULES = {
    SellerProfile.Tier.NEW: {"completed": 3, "id_verified": False},
    SellerProfile.Tier.VERIFIED: {"completed": 10, "id_verified": True},
    SellerProfile.Tier.ESTABLISHED: {"completed": 30, "id_verified": True},
}


def is_staff(user):
    return bool(
        user.roles
        & {
            Role.MODERATOR,
            Role.ADMIN,
            Role.SUPERADMIN,
            Role.FINANCE,
            Role.SUPPORT,
        }
    )


def can_publish(user, listing):
    if is_staff(user):
        return True, ""

    profile = getattr(user, "seller_profile", None)
    if not profile or profile.status != SellerProfile.Status.ACTIVE:
        return False, "An active seller profile is required to publish listings"

    category = listing.category
    if category.requires_preapproval and profile.tier == SellerProfile.Tier.NEW:
        return False, "This category requires manual approval for new sellers"

    if category.risk_level in ("high", "restricted"):
        verified = profile.id_verified and profile.address_verified
        payout_ready = profile.payout_verified or profile.manually_approved
        if not (verified and payout_ready):
            return False, "Additional verification is required for this category"

    active_count = (
        listing.seller.listings.filter(status="active").exclude(pk=listing.pk).count()
    )
    if active_count >= profile.active_listing_limit:
        return False, "Active listing limit reached for your trust tier"

    if listing.moderation_status in (
        listing.ModerationStatus.HELD,
        listing.ModerationStatus.REJECTED,
    ):
        return False, "Listing is held or rejected by moderation"

    return True, ""


def maybe_promote_seller(user):
    profile = getattr(user, "seller_profile", None)
    if not profile or profile.tier == SellerProfile.Tier.TRUSTED:
        return profile

    rule = PROMOTION_RULES[profile.tier]
    completed = Order.objects.filter(seller=user, status=Order.Status.COMPLETED).count()
    eligible = (
        completed >= rule["completed"]
        and profile.dispute_count == 0
        and profile.flag_count < 3
        and (not rule["id_verified"] or profile.id_verified)
    )
    if eligible:
        next_index = TIER_ORDER.index(profile.tier) + 1
        profile.set_tier(TIER_ORDER[next_index])
    return profile
