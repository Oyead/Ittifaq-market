from decimal import Decimal

from django.urls import reverse
from django.utils import timezone
from rest_framework import status
from rest_framework.test import APITestCase

from marketplace.models import Category, Listing, Order, Review, User


def make_user(phone, name):
    return User.objects.create_user(phone=phone, user_name=name)


class ReviewApiTests(APITestCase):
    def setUp(self):
        self.category = Category.objects.create(name="Home & Living")
        self.seller = make_user("+971501000010", "Seller One")
        self.buyer = make_user("+971501000011", "Buyer One")
        self.other = make_user("+971501000012", "Other Buyer")
        self.listing = Listing.objects.create(
            seller=self.seller,
            category=self.category,
            price=Decimal("240.00"),
            title="Brass lantern",
            slug="brass-lantern",
            status=Listing.Status.SOLD,
            condition=Listing.Condition.USED,
        )
        self.order = Order.objects.create(
            listing=self.listing,
            seller=self.seller,
            buyer=self.buyer,
            price=Decimal("240.00"),
            status=Order.Status.COMPLETED,
            completed_at=timezone.now(),
            fulfillment_method=Order.FulfillmentMethod.DELIVERY,
        )

    def payload(self, order=None):
        return {"order": (order or self.order).pk, "rating": 5, "body": "Exactly as described."}

    def test_buyer_can_review_completed_order(self):
        self.client.force_authenticate(user=self.buyer)
        response = self.client.post(reverse("review-list"), self.payload(), format="json")
        self.assertEqual(response.status_code, status.HTTP_201_CREATED, response.data)
        review = Review.objects.get()
        self.assertEqual(review.buyer, self.buyer)
        self.assertEqual(review.seller, self.seller)
        self.assertEqual(review.listing, self.listing)

        self.seller.refresh_from_db()
        self.assertEqual(self.seller.rating_count, 1)
        self.assertEqual(self.seller.rating_avg, Decimal("5.00"))

    def test_cannot_review_incomplete_order(self):
        self.order.status = Order.Status.FULFILLED
        self.order.save(update_fields=["status"])
        self.client.force_authenticate(user=self.buyer)
        response = self.client.post(reverse("review-list"), self.payload(), format="json")
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_cannot_review_someone_elses_order(self):
        self.client.force_authenticate(user=self.other)
        response = self.client.post(reverse("review-list"), self.payload(), format="json")
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_order_can_only_be_reviewed_once(self):
        self.client.force_authenticate(user=self.buyer)
        self.client.post(reverse("review-list"), self.payload(), format="json")
        response = self.client.post(reverse("review-list"), self.payload(), format="json")
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(Review.objects.count(), 1)

    def test_seller_can_reply_and_buyer_cannot(self):
        self.client.force_authenticate(user=self.buyer)
        self.client.post(reverse("review-list"), self.payload(), format="json")
        review = Review.objects.get()

        self.client.force_authenticate(user=self.buyer)
        response = self.client.post(
            reverse("review-reply", args=[review.pk]), {"reply": "Thanks!"}, format="json"
        )
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

        self.client.force_authenticate(user=self.seller)
        response = self.client.post(
            reverse("review-reply", args=[review.pk]), {"reply": "Thanks!"}, format="json"
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK, response.data)
        review.refresh_from_db()
        self.assertEqual(review.reply, "Thanks!")
        self.assertIsNotNone(review.reply_at)

    def test_public_seller_feed_is_anonymous(self):
        Review.objects.create(
            order=self.order,
            listing=self.listing,
            seller=self.seller,
            buyer=self.buyer,
            rating=5,
            body="Great.",
        )
        response = self.client.get(reverse("review-list"), {"seller": self.seller.pk})
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(response.data["results"]), 1)

    def test_public_listing_feed_filters_by_listing(self):
        other_listing = Listing.objects.create(
            seller=self.seller,
            category=self.category,
            price=Decimal("180.00"),
            title="Ceramic tagine",
            slug="ceramic-tagine",
            status=Listing.Status.SOLD,
            condition=Listing.Condition.USED,
        )
        other_order = Order.objects.create(
            listing=other_listing,
            seller=self.seller,
            buyer=self.other,
            price=Decimal("180.00"),
            status=Order.Status.COMPLETED,
            completed_at=timezone.now(),
            fulfillment_method=Order.FulfillmentMethod.DELIVERY,
        )
        Review.objects.create(
            order=self.order,
            listing=self.listing,
            seller=self.seller,
            buyer=self.buyer,
            rating=5,
            body="Great lantern.",
        )
        Review.objects.create(
            order=other_order,
            listing=other_listing,
            seller=self.seller,
            buyer=self.other,
            rating=4,
            body="Good tagine.",
        )

        response = self.client.get(
            reverse("review-list"), {"listing": self.listing.pk}
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(response.data["results"]), 1)
        self.assertEqual(
            response.data["results"][0]["listing_id"], self.listing.pk
        )

    def test_personal_feed_requires_auth_and_scopes_direction(self):
        Review.objects.create(
            order=self.order,
            listing=self.listing,
            seller=self.seller,
            buyer=self.buyer,
            rating=4,
            body="Good.",
        )
        self.assertEqual(
            self.client.get(reverse("review-list")).status_code,
            status.HTTP_403_FORBIDDEN,
        )

        self.client.force_authenticate(user=self.seller)
        received = self.client.get(reverse("review-list"), {"direction": "received"})
        self.assertEqual(received.status_code, status.HTTP_200_OK)
        self.assertEqual(len(received.data["results"]), 1)

        left = self.client.get(reverse("review-list"), {"direction": "left"})
        self.assertEqual(left.status_code, status.HTTP_200_OK)
        self.assertEqual(len(left.data["results"]), 0)

        self.client.force_authenticate(user=self.buyer)
        left = self.client.get(reverse("review-list"), {"direction": "left"})
        self.assertEqual(len(left.data["results"]), 1)

    def test_summary_returns_aggregate(self):
        Review.objects.create(
            order=self.order,
            listing=self.listing,
            seller=self.seller,
            buyer=self.buyer,
            rating=4,
            body="Good.",
        )
        response = self.client.get(reverse("review-summary"), {"seller": self.seller.pk})
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["count"], 1)
        self.assertEqual(response.data["average"], "4.00")
        self.assertEqual(response.data["positive_ratio"], 100)
