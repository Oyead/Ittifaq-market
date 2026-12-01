from django.urls import reverse
from django.utils import timezone
from rest_framework import status
from rest_framework.test import APITestCase

from marketplace.models import (
    Category,
    Listing,
    Order,
    Payment,
    Role,
    SellerProfile,
    User,
    grant_role,
)


def make_user(phone, name, verified=True):
    user = User.objects.create_user(phone=phone, user_name=name)
    if verified:
        user.phone_verified_at = timezone.now()
        user.save(update_fields=["phone_verified_at"])
    return user


class ApiSmokeTests(APITestCase):
    def setUp(self):
        self.user = make_user("+971501000001", "Test User")

    def test_categories_endpoint_is_public(self):
        Category.objects.create(name="Electronics")
        response = self.client.get(reverse("category-list"))
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["results"][0]["name"], "Electronics")

    def test_users_endpoint_hides_sensitive_fields(self):
        self.client.force_authenticate(user=self.user)
        response = self.client.get(reverse("user-list"))
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        result = response.data["results"][0]
        for field in ("password", "password_hash", "phone", "user_email", "token_version"):
            self.assertNotIn(field, result)

    def test_anonymous_cannot_read_orders_or_payments(self):
        self.assertEqual(
            self.client.get(reverse("order-list")).status_code,
            status.HTTP_403_FORBIDDEN,
        )
        self.assertEqual(
            self.client.get(reverse("payment-list")).status_code,
            status.HTTP_403_FORBIDDEN,
        )


class ListingCrudTests(APITestCase):
    def setUp(self):
        self.category = Category.objects.create(name="Electronics")
        self.seller = User.objects.create(
            user_email="seller@example.com",
            user_name="Seller",
            password_hash="secret",
        )
        self.auth_user = get_user_model().objects.create_user(
            username="seller", password="pass"
        )
        self.payload = {
            "price": "25.50",
            "category": self.category.id,
            "seller": self.seller.user_id,
            "description": "Used laptop",
            "status": "active",
        }

    def test_anonymous_post_is_rejected(self):
        response = self.client.post(reverse("listing-list"), self.payload, format="json")
        self.assertIn(
            response.status_code,
            [status.HTTP_401_UNAUTHORIZED, status.HTTP_403_FORBIDDEN],
        )

    def test_authenticated_post_creates_listing(self):
        self.client.force_authenticate(user=self.auth_user)
        response = self.client.post(reverse("listing-list"), self.payload, format="json")
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(Listing.objects.count(), 1)
        self.assertEqual(Listing.objects.first().seller, self.seller)

    def test_negative_price_is_rejected(self):
        self.client.force_authenticate(user=self.auth_user)
        payload = {**self.payload, "price": "-1.00"}
        response = self.client.post(reverse("listing-list"), payload, format="json")
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_anonymous_update_and_delete_are_rejected(self):
        listing = Listing.objects.create(
            price="25.50", category=self.category, seller=self.seller
        )
        url = reverse("listing-detail", args=[listing.listing_id])
        for method in ("put", "patch", "delete"):
            response = getattr(self.client, method)(url, self.payload, format="json")
            self.assertIn(
                response.status_code,
                [status.HTTP_401_UNAUTHORIZED, status.HTTP_403_FORBIDDEN],
            )

    def test_authenticated_put_updates_listing(self):
        self.client.force_authenticate(user=self.auth_user)
        listing = Listing.objects.create(
            price="25.50", category=self.category, seller=self.seller
        )
        url = reverse("listing-detail", args=[listing.listing_id])
        payload = {**self.payload, "price": "30.00", "description": "Updated"}
        response = self.client.put(url, payload, format="json")
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        listing.refresh_from_db()
        self.assertEqual(str(listing.price), "30.00")
        self.assertEqual(listing.description, "Updated")

    def test_authenticated_patch_updates_listing(self):
        self.client.force_authenticate(user=self.auth_user)
        listing = Listing.objects.create(
            price="25.50", category=self.category, seller=self.seller
        )
        url = reverse("listing-detail", args=[listing.listing_id])
        response = self.client.patch(url, {"price": "40.00"}, format="json")
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        listing.refresh_from_db()
        self.assertEqual(str(listing.price), "40.00")

    def test_authenticated_delete_removes_listing(self):
        self.client.force_authenticate(user=self.auth_user)
        listing = Listing.objects.create(
            price="25.50", category=self.category, seller=self.seller
        )
        url = reverse("listing-detail", args=[listing.listing_id])
        response = self.client.delete(url)
        self.assertEqual(response.status_code, status.HTTP_204_NO_CONTENT)
        self.assertEqual(Listing.objects.count(), 0)
