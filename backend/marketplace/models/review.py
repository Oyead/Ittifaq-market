from django.conf import settings
from django.db import models
from django.db.models import F, Q

from .listing import Listing
from .order import Order


class Review(models.Model):
    review_id = models.BigAutoField(primary_key=True)
    order = models.OneToOneField(
        Order,
        db_column="order_id",
        on_delete=models.RESTRICT,
        related_name="review",
    )
    listing = models.ForeignKey(
        Listing,
        db_column="listing_id",
        on_delete=models.RESTRICT,
        related_name="reviews",
        db_index=False,
    )
    seller = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        db_column="seller_id",
        on_delete=models.RESTRICT,
        related_name="reviews_received",
        db_index=False,
    )
    buyer = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        db_column="buyer_id",
        on_delete=models.RESTRICT,
        related_name="reviews_written",
        db_index=False,
    )
    rating = models.PositiveSmallIntegerField()
    body = models.TextField()
    reply = models.TextField(blank=True, default="")
    reply_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "reviews"
        constraints = [
            models.CheckConstraint(
                condition=Q(rating__gte=1, rating__lte=5),
                name="reviews_rating_range",
            ),
            models.CheckConstraint(
                condition=~Q(buyer=F("seller")),
                name="reviews_distinct_parties",
            ),
        ]
        indexes = [
            models.Index(fields=["seller"], name="idx_reviews_seller_id"),
            models.Index(fields=["buyer"], name="idx_reviews_buyer_id"),
            models.Index(fields=["listing"], name="idx_reviews_listing_id"),
            models.Index(fields=["created_at"], name="idx_reviews_created_at"),
        ]

    def __str__(self):
        return f"{self.order_id}:{self.rating}"
