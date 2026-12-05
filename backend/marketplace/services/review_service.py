from decimal import Decimal, ROUND_HALF_UP

from django.db.models import Avg, Count
from django.utils import timezone

from marketplace.models import Review


def recompute_seller_rating(seller):
    seller_id = seller.pk if hasattr(seller, "pk") else seller
    aggregate = Review.objects.filter(seller_id=seller_id).aggregate(
        count=Count("review_id"), average=Avg("rating")
    )
    count = aggregate["count"] or 0
    average = aggregate["average"]
    rating = (
        Decimal(str(average)).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)
        if average is not None
        else Decimal("0.00")
    )

    from marketplace.models import User

    User.objects.filter(pk=seller_id).update(
        rating_avg=rating,
        rating_count=count,
    )
    return rating, count


def mark_reply(review, reply):
    review.reply = reply
    review.reply_at = timezone.now()
    review.save(update_fields=["reply", "reply_at", "updated_at"])
    return review
