import json
from unittest.mock import patch

from django.core.cache import cache
from django.test import override_settings
from django.urls import reverse
from django.utils import timezone
from rest_framework import status
from rest_framework.test import APITestCase

from marketplace.models import Category, Listing, ListingInquiry, PhoneOTP, Role, User


@override_settings(TEXTBEE_API_KEY="", OTP_DEV_REVEAL=True)
class AuthFlowTests(APITestCase):
    password = "Str0ngPassw0rd!"

    def setUp(self):
        cache.clear()

    def register(self, email="user@example.com", phone="+971501000101"):
        response = self.client.post(
            reverse("auth-register"),
            {
                "user_name": "New User",
                "user_email": email,
                "phone": phone,
                "password": self.password,
            },
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        return response.data

    def request_code(self):
        response = self.client.post(reverse("auth-otp-request"))
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        return response.data["dev_code"]

    def make_listing(self):
        seller = User.objects.create_user(phone="+971501000199", user_name="Seller")
        seller.phone_verified_at = timezone.now()
        seller.save(update_fields=["phone_verified_at"])
        category = Category.objects.create(name="Electronics")
        return Listing.objects.create(
            price="25.50",
            category=category,
            seller=seller,
            status=Listing.Status.ACTIVE,
        )

    def test_register_creates_user_and_session(self):
        self.register()
        user = User.objects.get(phone="+971501000101")
        self.assertEqual(user.user_email, "user@example.com")
        self.assertTrue(user.check_password(self.password))
        self.assertIsNone(user.phone_verified_at)
        self.assertTrue(user.has_role(Role.BUYER))
        self.assertIsNotNone(user.seller_profile)

        me = self.client.get(reverse("auth-me"))
        self.assertEqual(me.status_code, status.HTTP_200_OK)
        self.assertEqual(me.data["user_id"], user.pk)

    def test_login_with_email_and_password(self):
        self.register()
        self.client.post(reverse("auth-logout"))
        response = self.client.post(
            reverse("auth-password-login"),
            {"identifier": "user@example.com", "password": self.password},
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(
            self.client.get(reverse("auth-me")).status_code, status.HTTP_200_OK
        )

    def test_phone_otp_verification_sets_timestamp(self):
        self.register()
        code = self.request_code()
        response = self.client.post(
            reverse("auth-otp-verify"), {"code": code}, format="json"
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        user = User.objects.get(phone="+971501000101")
        self.assertIsNotNone(user.phone_verified_at)
        self.assertIsNotNone(response.data["phone_verified_at"])

    def test_otp_requires_authentication(self):
        self.register()
        self.client.post(reverse("auth-logout"))
        self.assertEqual(
            self.client.post(reverse("auth-otp-request")).status_code,
            status.HTTP_403_FORBIDDEN,
        )
        self.assertEqual(
            self.client.post(
                reverse("auth-otp-verify"), {"code": "123456"}, format="json"
            ).status_code,
            status.HTTP_403_FORBIDDEN,
        )

    def test_wrong_otp_is_rejected(self):
        self.register()
        self.request_code()
        response = self.client.post(
            reverse("auth-otp-verify"), {"code": "000000"}, format="json"
        )
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(PhoneOTP.objects.get().attempts, 1)

    def test_otp_is_single_use(self):
        self.register()
        code = self.request_code()
        self.client.post(reverse("auth-otp-verify"), {"code": code}, format="json")
        self.client.post(reverse("auth-logout"))
        self.client.post(
            reverse("auth-password-login"),
            {"identifier": "user@example.com", "password": self.password},
            format="json",
        )
        response = self.client.post(
            reverse("auth-otp-verify"), {"code": code}, format="json"
        )
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_logout_invalidates_session(self):
        self.register()
        self.assertEqual(self.client.post(reverse("auth-logout")).status_code, 204)
        self.assertEqual(
            self.client.get(reverse("auth-me")).status_code,
            status.HTTP_403_FORBIDDEN,
        )

    def test_password_can_be_changed(self):
        self.register()
        response = self.client.post(
            reverse("auth-password-set"), {"password": "An0therPassw0rd!"}, format="json"
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.client.post(reverse("auth-logout"))
        self.assertEqual(
            self.client.post(
                reverse("auth-password-login"),
                {"identifier": "user@example.com", "password": "An0therPassw0rd!"},
                format="json",
            ).status_code,
            status.HTTP_200_OK,
        )

    def test_unverified_user_cannot_create_listing_order_or_contact(self):
        self.register()
        listing = self.make_listing()
        self.assertEqual(
            self.client.post(
                reverse("listing-list"),
                {
                    "price": "10.00",
                    "category": listing.category_id,
                    "description": "Item",
                    "status": "draft",
                },
                format="json",
            ).status_code,
            status.HTTP_403_FORBIDDEN,
        )
        self.assertEqual(
            self.client.post(
                reverse("order-list"),
                {"listing": listing.listing_id, "fulfillment_method": "pickup"},
                format="json",
            ).status_code,
            status.HTTP_403_FORBIDDEN,
        )
        self.assertEqual(
            self.client.post(
                reverse("listing-contact", args=[listing.listing_id]),
                {"message": "Is this available?"},
                format="json",
            ).status_code,
            status.HTTP_403_FORBIDDEN,
        )

    def test_verified_user_can_create_listing_order_and_contact(self):
        self.register()
        code = self.request_code()
        self.client.post(reverse("auth-otp-verify"), {"code": code}, format="json")
        listing = self.make_listing()

        created = self.client.post(
            reverse("listing-list"),
            {
                "price": "10.00",
                "category": listing.category_id,
                "description": "Item",
                "status": "draft",
            },
            format="json",
        )
        self.assertEqual(created.status_code, status.HTTP_201_CREATED)

        order = self.client.post(
            reverse("order-list"),
            {"listing": listing.listing_id, "fulfillment_method": "pickup"},
            format="json",
        )
        self.assertEqual(order.status_code, status.HTTP_201_CREATED)

        contact = self.client.post(
            reverse("listing-contact", args=[listing.listing_id]),
            {"message": "Is this available?"},
            format="json",
        )
        self.assertEqual(contact.status_code, status.HTTP_201_CREATED)
        from marketplace.models import Conversation, Message
        conversation = Conversation.objects.get()
        self.assertEqual(conversation.buyer.phone, "+971501000101")
        self.assertEqual(conversation.seller.phone, "+971501000199")
        message = Message.objects.get(conversation=conversation)
        self.assertEqual(message.body, "Is this available?")
        self.assertEqual(message.sender.phone, "+971501000101")

    def test_register_rejects_password_without_uppercase_or_number(self):
        response = self.client.post(
            reverse("auth-register"),
            {
                "user_name": "New User",
                "user_email": "weak@example.com",
                "phone": "+971501000202",
                "password": "lowercaseonly",
            },
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("uppercase letter and one number", response.data["detail"])
        self.assertFalse(User.objects.filter(user_email="weak@example.com").exists())

    def test_set_password_rejects_current_password(self):
        self.register()
        response = self.client.post(
            reverse("auth-password-set"),
            {"password": self.password},
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(
            response.data["detail"],
            "New password must be different from your current password.",
        )


@override_settings(
    TEXTBEE_API_KEY="test-key",
    TEXTBEE_DEVICE_ID="device-1",
    TEXTBEE_BASE_URL="https://api.textbee.dev/api/v1",
    OTP_DEV_REVEAL=False,
)
class TextBeeSmsTests(APITestCase):
    def setUp(self):
        cache.clear()
        self.user = User.objects.create_user(
            phone="+971501234567", user_name="Sms User", user_email="sms@example.com"
        )
        self.client.force_authenticate(user=self.user)

    def test_otp_request_posts_to_textbee(self):
        with patch("marketplace.auth.services.urllib.request.urlopen") as mocked:
            mocked.return_value.__enter__.return_value.read.return_value = (
                b'{"data":{"success":true,"smsBatchId":"batch-1"}}'
            )
            response = self.client.post(reverse("auth-otp-request"))

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertNotIn("dev_code", response.data)
        request = mocked.call_args.args[0]
        self.assertEqual(
            request.full_url, "https://api.textbee.dev/api/v1/gateway/send-sms"
        )
        self.assertEqual(request.get_header("X-api-key"), "test-key")
        body = json.loads(request.data)
        self.assertEqual(body["recipients"], ["+971501234567"])
        self.assertEqual(body["deviceId"], "device-1")
        self.assertIn("verification code", body["message"])
