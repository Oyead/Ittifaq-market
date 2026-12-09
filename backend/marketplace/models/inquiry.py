from django.conf import settings
from django.db import models

from .listing import Listing


class ListingInquiry(models.Model):
    inquiry_id = models.BigAutoField(primary_key=True)
    listing = models.ForeignKey(
        Listing,
        on_delete=models.CASCADE,
        related_name="inquiries",
    )
    sender = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        related_name="sent_inquiries",
    )
    recipient = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        related_name="received_inquiries",
    )
    message = models.TextField()
    read_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "listing_inquiries"
        indexes = [
            models.Index(fields=["listing", "-created_at"], name="idx_inquiry_listing_created"),
            models.Index(fields=["recipient", "-created_at"], name="idx_inquiry_recipient_created"),
            models.Index(fields=["recipient", "read_at"], name="idx_inquiry_recipient_read"),
        ]

    def __str__(self):
        return f"Inquiry {self.inquiry_id} on {self.listing_id}"
