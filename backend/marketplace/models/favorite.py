from django.conf import settings
from django.db import models

from .listing import Listing


class ListingFavorite(models.Model):
    favorite_id = models.BigAutoField(primary_key=True)
    listing = models.ForeignKey(
        Listing,
        on_delete=models.CASCADE,
        related_name="favorites",
    )
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="favorite_listings",
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "listing_favorites"
        constraints = [
            models.UniqueConstraint(
                fields=["listing", "user"],
                name="listing_favorites_unique",
            ),
        ]
        indexes = [
            models.Index(fields=["user", "-created_at"], name="idx_favorites_user_created"),
            models.Index(fields=["listing"], name="idx_favorites_listing"),
        ]

    def __str__(self):
        return f"{self.user_id} saved {self.listing_id}"
