from django.urls import reverse
from django.utils import timezone
from rest_framework import status
from rest_framework.test import APITestCase

from marketplace.models import (
    Category,
    Listing,
    ListingFavorite,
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
        self.user = make_user("+201001000001", "Test User")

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
        self.seller = make_user("+201001000002", "Seller")
        grant_role(self.seller, Role.SELLER)
        profile = self.seller.seller_profile
        profile.status = SellerProfile.Status.ACTIVE
        profile.tier = SellerProfile.Tier.VERIFIED
        profile.active_listing_limit = 10
        profile.save()
        self.other = make_user("+201001000003", "Other")
        self.payload = {
            "price": "25.50",
            "category": self.category.id,
            "description": "Used laptop",
            "status": "draft",
        }

    def test_anonymous_post_is_rejected(self):
        response = self.client.post(reverse("listing-list"), self.payload, format="json")
        self.assertIn(
            response.status_code,
            [status.HTTP_401_UNAUTHORIZED, status.HTTP_403_FORBIDDEN],
        )

    def test_seller_creates_listing_with_authenticated_seller(self):
        self.client.force_authenticate(user=self.seller)
        payload = {**self.payload, "seller": self.other.pk}
        response = self.client.post(reverse("listing-list"), payload, format="json")
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(Listing.objects.get().seller, self.seller)

    def test_negative_price_is_rejected(self):
        self.client.force_authenticate(user=self.seller)
        response = self.client.post(
            reverse("listing-list"), {**self.payload, "price": "-1.00"}, format="json"
        )
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_publish_requires_active_seller_profile(self):
        profile = self.seller.seller_profile
        profile.status = SellerProfile.Status.PENDING
        profile.save()
        listing = Listing.objects.create(
            price="25.50", category=self.category, seller=self.seller, status="draft"
        )
        self.client.force_authenticate(user=self.seller)
        response = self.client.post(reverse("listing-publish", args=[listing.listing_id]))
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    def test_publish_succeeds_for_active_seller(self):
        listing = Listing.objects.create(
            price="25.50", category=self.category, seller=self.seller, status="draft"
        )
        self.client.force_authenticate(user=self.seller)
        response = self.client.post(reverse("listing-publish", args=[listing.listing_id]))
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        listing.refresh_from_db()
        self.assertEqual(listing.status, Listing.Status.ACTIVE)

    def test_other_user_cannot_update_or_delete(self):
        listing = Listing.objects.create(
            price="25.50", category=self.category, seller=self.seller
        )
        self.client.force_authenticate(user=self.other)
        url = reverse("listing-detail", args=[listing.listing_id])
        for method in ("put", "patch", "delete"):
            response = getattr(self.client, method)(url, self.payload, format="json")
            self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    def test_owner_can_update_and_soft_delete(self):
        listing = Listing.objects.create(
            price="25.50", category=self.category, seller=self.seller
        )
        self.client.force_authenticate(user=self.seller)
        url = reverse("listing-detail", args=[listing.listing_id])
        response = self.client.patch(url, {"price": "40.00"}, format="json")
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        response = self.client.delete(url)
        self.assertEqual(response.status_code, status.HTTP_204_NO_CONTENT)
        listing.refresh_from_db()
        self.assertEqual(listing.status, Listing.Status.REMOVED)
        self.assertEqual(Listing.objects.count(), 1)

    def test_guest_sees_only_active_listings(self):
        Listing.objects.create(
            price="10", category=self.category, seller=self.seller, status="active"
        )
        Listing.objects.create(
            price="20", category=self.category, seller=self.seller, status="draft"
        )
        response = self.client.get(reverse("listing-list"))
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(response.data["results"]), 1)


class ListingFavoriteTests(APITestCase):
    def setUp(self):
        self.category = Category.objects.create(name="Furniture")
        self.seller = make_user("+201001000020", "Seller")
        self.buyer = make_user("+201001000021", "Buyer")
        self.listing = Listing.objects.create(
            price="100.00",
            category=self.category,
            seller=self.seller,
            title="Writing desk",
            slug="writing-desk",
            status=Listing.Status.ACTIVE,
            views=10,
        )

    def test_save_requires_authentication(self):
        response = self.client.post(
            reverse("listing-save", args=[self.listing.pk])
        )
        self.assertIn(
            response.status_code,
            [status.HTTP_401_UNAUTHORIZED, status.HTTP_403_FORBIDDEN],
        )

    def test_save_is_idempotent_and_returns_real_count(self):
        self.client.force_authenticate(user=self.buyer)
        url = reverse("listing-save", args=[self.listing.pk])

        response = self.client.post(url)
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["saved"], 1)
        self.assertTrue(response.data["is_saved"])

        response = self.client.post(url)
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["saved"], 1)
        self.assertEqual(
            ListingFavorite.objects.filter(
                listing=self.listing, user=self.buyer
            ).count(),
            1,
        )

    def test_unsave_removes_favorite_and_returns_real_count(self):
        ListingFavorite.objects.create(listing=self.listing, user=self.buyer)

        self.client.force_authenticate(user=self.buyer)
        response = self.client.post(
            reverse("listing-unsave", args=[self.listing.pk])
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["saved"], 0)
        self.assertFalse(response.data["is_saved"])
        self.assertFalse(
            ListingFavorite.objects.filter(
                listing=self.listing, user=self.buyer
            ).exists()
        )

    def test_saved_count_reflects_actual_favorites(self):
        other = make_user("+201001000022", "Other Buyer")
        ListingFavorite.objects.create(listing=self.listing, user=self.buyer)
        ListingFavorite.objects.create(listing=self.listing, user=other)

        response = self.client.get(
            reverse("listing-list"), {"slug": self.listing.slug}
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["results"][0]["saved"], 2)

    def test_detail_serializer_reports_saved_state(self):
        ListingFavorite.objects.create(listing=self.listing, user=self.buyer)
        self.client.force_authenticate(user=self.buyer)
        response = self.client.get(
            reverse("listing-list"), {"slug": self.listing.slug}
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertTrue(response.data["results"][0]["is_saved"])

    def test_favorites_filter_returns_only_users_saved_listings(self):
        other = make_user("+201001000023", "Other Buyer")
        ListingFavorite.objects.create(listing=self.listing, user=self.buyer)
        ListingFavorite.objects.create(listing=self.listing, user=other)
        other_listing = Listing.objects.create(
            price="80.00",
            category=self.category,
            seller=self.seller,
            title="Other desk",
            slug="other-desk",
            status=Listing.Status.ACTIVE,
        )
        ListingFavorite.objects.create(listing=other_listing, user=other)

        self.client.force_authenticate(user=self.buyer)
        response = self.client.get(reverse("listing-list"), {"favorites": "1"})
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        results = response.data["results"]
        self.assertEqual([result["listing_id"] for result in results], [self.listing.pk])
        self.assertEqual(results[0]["saved"], 2)

    def test_favorites_count_matches_users_saved_listings(self):
        other = make_user("+201001000024", "Another Buyer")
        ListingFavorite.objects.create(listing=self.listing, user=self.buyer)
        other_listing = Listing.objects.create(
            price="80.00",
            category=self.category,
            seller=self.seller,
            title="Other desk",
            slug="other-desk-count",
            status=Listing.Status.ACTIVE,
        )
        ListingFavorite.objects.create(listing=other_listing, user=other)

        self.client.force_authenticate(user=self.buyer)
        response = self.client.get(reverse("listing-favorites-count"))
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["count"], 1)

    def test_view_increments_counter(self):
        response = self.client.post(
            reverse("listing-view", args=[self.listing.pk])
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["views"], 11)


class SellerPublicProfileTests(APITestCase):
    def setUp(self):
        self.category = Category.objects.create(name="Furniture")
        self.seller = make_user("+201001000030", "Layla Al Nuaimi")
        self.seller.location = "Maadi, Cairo"
        self.seller.save(update_fields=["location"])
        profile = self.seller.seller_profile
        profile.status = SellerProfile.Status.ACTIVE
        profile.tier = SellerProfile.Tier.NEW
        profile.save()
        self.buyer = make_user("+201001000031", "Buyer")
        self.listing = Listing.objects.create(
            price="100.00",
            category=self.category,
            seller=self.seller,
            title="Brass lantern",
            slug="brass-lantern",
            status=Listing.Status.ACTIVE,
            location="Maadi, Cairo",
        )

    def test_public_detail_by_numeric_id_reports_real_counts(self):
        Order.objects.create(
            listing=self.listing,
            price="100.00",
            seller=self.seller,
            buyer=self.buyer,
            status=Order.Status.COMPLETED,
        )
        response = self.client.get(reverse("seller-detail", args=[self.seller.pk]))
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["user_id"], self.seller.pk)
        self.assertEqual(response.data["name"], "Layla Al Nuaimi")
        self.assertEqual(response.data["slug"], "layla-al-nuaimi")
        self.assertEqual(response.data["location"], "Maadi, Cairo")
        self.assertEqual(response.data["active_listings"], 1)
        self.assertEqual(response.data["sales"], 1)
        self.assertEqual(response.data["review_count"], 0)
        self.assertEqual(float(response.data["rating"]), 0.0)
        self.assertTrue(response.data["verified"])
        self.assertIn("Phone verified", response.data["badges"])

    def test_public_detail_by_slug_reports_zero_activity(self):
        response = self.client.get(
            reverse("seller-detail", args=["layla-al-nuaimi"])
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["sales"], 0)
        self.assertEqual(response.data["review_count"], 0)
        self.assertEqual(response.data["active_listings"], 1)

    def test_unknown_seller_returns_404(self):
        response = self.client.get(reverse("seller-detail", args=["nobody"]))
        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)

    def test_seller_list_avoids_n_plus_one_queries(self):
        for index in range(5):
            seller = make_user(f"+2010010000{40 + index}", f"Seller {index}")
            SellerProfile.objects.get_or_create(user=seller)
            listing = Listing.objects.create(
                price="50.00",
                category=self.category,
                seller=seller,
                title=f"Item {index}",
                status=Listing.Status.ACTIVE,
                glyph="fashion",
                tone="gold",
            )
            Order.objects.create(
                listing=listing,
                price="50.00",
                seller=seller,
                buyer=self.buyer,
                status=Order.Status.COMPLETED,
            )

        with self.assertNumQueries(2):
            response = self.client.get(reverse("seller-list"))
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        by_name = {row["name"]: row for row in response.data["results"]}
        self.assertEqual(by_name["Seller 0"]["sales"], 1)
        self.assertEqual(by_name["Seller 0"]["active_listings"], 1)
        self.assertEqual(by_name["Seller 0"]["glyph"], "fashion")
        self.assertEqual(by_name["Seller 0"]["tone"], "gold")


class OrderTests(APITestCase):
    def setUp(self):
        self.category = Category.objects.create(name="Furniture")
        self.seller = make_user("+201001000004", "Seller")
        self.buyer = make_user("+201001000005", "Buyer")
        self.other = make_user("+201001000006", "Other")
        self.listing = Listing.objects.create(
            price="100.00",
            category=self.category,
            seller=self.seller,
            status=Listing.Status.ACTIVE,
        )

    def test_buyer_creates_order_with_server_side_price(self):
        self.client.force_authenticate(user=self.buyer)
        response = self.client.post(
            reverse("order-list"),
            {"listing": self.listing.listing_id, "fulfillment_method": "pickup"},
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        order = Order.objects.get()
        self.assertEqual(order.buyer, self.buyer)
        self.assertEqual(order.seller, self.seller)
        self.assertEqual(str(order.price), "100.00")

    def test_seller_cannot_buy_own_listing(self):
        self.client.force_authenticate(user=self.seller)
        response = self.client.post(
            reverse("order-list"), {"listing": self.listing.listing_id}, format="json"
        )
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_buyer_cannot_read_another_buyers_order(self):
        order = Order.objects.create(
            listing=self.listing,
            price=self.listing.price,
            seller=self.seller,
            buyer=self.buyer,
        )
        self.client.force_authenticate(user=self.other)
        response = self.client.get(reverse("order-detail", args=[order.order_id]))
        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)

    def test_mock_checkout_accepts_cash_on_delivery(self):
        self.client.force_authenticate(user=self.buyer)
        response = self.client.post(
            reverse("order-mock-checkout"),
            {"listing": self.listing.listing_id, "payment_method": "cashondelivery"},
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(response.data["payment"]["provider"], "cash_on_delivery")

    def test_order_status_transitions(self):
        order = Order.objects.create(
            listing=self.listing,
            price=self.listing.price,
            seller=self.seller,
            buyer=self.buyer,
            status=Order.Status.PAID,
        )
        self.client.force_authenticate(user=self.seller)
        response = self.client.post(reverse("order-fulfill", args=[order.order_id]))
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        order.refresh_from_db()
        self.assertEqual(order.status, Order.Status.FULFILLED)

        self.client.force_authenticate(user=self.buyer)
        response = self.client.post(reverse("order-complete", args=[order.order_id]))
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        order.refresh_from_db()
        self.assertEqual(order.status, Order.Status.COMPLETED)


class PaymentTests(APITestCase):
    def setUp(self):
        self.category = Category.objects.create(name="Services")
        self.seller = make_user("+201001000007", "Seller")
        self.buyer = make_user("+201001000008", "Buyer")
        self.finance = make_user("+201001000009", "Finance")
        grant_role(self.finance, Role.FINANCE)
        listing = Listing.objects.create(
            price="50.00", category=self.category, seller=self.seller
        )
        self.order = Order.objects.create(
            listing=listing, price=listing.price, seller=self.seller, buyer=self.buyer
        )
        self.payment = Payment.objects.create(
            order=self.order,
            type=Payment.Type.PAYMENT,
            price="50.00",
            status=Payment.Status.CAPTURED,
            provider="PayTabs",
            provider_ref="PT-123456",
        )

    def test_buyer_sees_masked_provider_ref(self):
        self.client.force_authenticate(user=self.buyer)
        response = self.client.get(reverse("payment-detail", args=[self.payment.id]))
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["provider_ref"], "***3456")

    def test_finance_sees_full_provider_ref(self):
        self.client.force_authenticate(user=self.finance)
        response = self.client.get(reverse("payment-detail", args=[self.payment.id]))
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["provider_ref"], "PT-123456")

    def test_unrelated_user_cannot_read_payment(self):
        other = make_user("+201001000010", "Other")
        self.client.force_authenticate(user=other)
        response = self.client.get(reverse("payment-detail", args=[self.payment.id]))
        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)
