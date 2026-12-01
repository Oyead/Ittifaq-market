from django.utils import timezone

from marketplace.models import Listing

BLOCKED_TERMS = ("whatsapp", "telegram", "click here", "free money", "guaranteed return")
PROHIBITED_TERMS = ("counterfeit", "fake id", "prescription without", "stolen")
HIGH_VALUE_THRESHOLD = 100000


def evaluate_listing(listing):
    score = 0
    reasons = []
    description = (listing.description or "").lower()

    if any(term in description for term in PROHIBITED_TERMS):
        score += 60
        reasons.append("prohibited item keywords")
    elif any(term in description for term in BLOCKED_TERMS):
        score += 40
        reasons.append("scam or off-platform contact keywords")

    if listing.price >= HIGH_VALUE_THRESHOLD and listing.category.risk_level == "low":
        score += 20
        reasons.append("unusual price for category")

    duplicate = (
        Listing.objects.filter(seller=listing.seller, description=listing.description)
        .exclude(pk=listing.pk)
        .exists()
    )
    if duplicate and listing.description:
        score += 25
        reasons.append("duplicate listing")

    recent_count = (
        Listing.objects.filter(
            seller=listing.seller,
            created_at__gte=timezone.now() - timezone.timedelta(hours=1),
        )
        .exclude(pk=listing.pk)
        .count()
    )
    if recent_count >= 5:
        score += 15
        reasons.append("high posting velocity")

    if listing.category.risk_level in ("high", "restricted"):
        score += 10
        reasons.append("high-risk category")

    if score >= 50:
        moderation = Listing.ModerationStatus.HELD
    elif score >= 25 or listing.category.requires_preapproval:
        moderation = Listing.ModerationStatus.PENDING_REVIEW
    else:
        moderation = Listing.ModerationStatus.AUTO_APPROVED

    listing.risk_score = min(score, 100)
    listing.moderation_status = moderation
    listing.hold_reason = "; ".join(reasons)
    if moderation == Listing.ModerationStatus.AUTO_APPROVED and not listing.published_at:
        listing.published_at = timezone.now()
    listing.save(
        update_fields=[
            "risk_score",
            "moderation_status",
            "hold_reason",
            "published_at",
            "updated_at",
        ]
    )
    return listing
