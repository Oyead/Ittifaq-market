from django.urls import reverse
from django.utils import timezone
from rest_framework import status
from rest_framework.test import APITestCase

from marketplace.models import Role, SellerProfile, User, grant_role


def make_user(phone, name, verified=True):
    user = User.objects.create_user(phone=phone, user_name=name)
    if verified:
        user.phone_verified_at = timezone.now()
        user.save(update_fields=["phone_verified_at"])
    return user


class RoleManagementTests(APITestCase):
    def setUp(self):
        self.admin = make_user("+971501000201", "Admin")
        grant_role(self.admin, Role.ADMIN)
        self.superadmin = make_user("+971501000202", "Superadmin")
        grant_role(self.superadmin, Role.SUPERADMIN)
        self.target = make_user("+971501000203", "Target")

    def test_admin_can_grant_and_revoke_role(self):
        self.client.force_authenticate(user=self.admin)
        response = self.client.post(
            reverse("auth-roles"), {"user_id": self.target.pk, "role": Role.FINANCE}
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertTrue(self.target.has_role(Role.FINANCE))

        response = self.client.delete(
            reverse("auth-roles"), {"user_id": self.target.pk, "role": Role.FINANCE}
        )
        self.assertEqual(response.status_code, status.HTTP_204_NO_CONTENT)
        self.assertFalse(self.target.has_role(Role.FINANCE))

    def test_admin_cannot_grant_superadmin(self):
        self.client.force_authenticate(user=self.admin)
        response = self.client.post(
            reverse("auth-roles"), {"user_id": self.target.pk, "role": Role.SUPERADMIN}
        )
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_superadmin_can_grant_superadmin(self):
        self.client.force_authenticate(user=self.superadmin)
        response = self.client.post(
            reverse("auth-roles"), {"user_id": self.target.pk, "role": Role.SUPERADMIN}
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK)

    def test_non_admin_cannot_grant_roles(self):
        self.client.force_authenticate(user=self.target)
        response = self.client.post(
            reverse("auth-roles"), {"user_id": self.target.pk, "role": Role.ADMIN}
        )
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)


class SellerVerificationTests(APITestCase):
    def setUp(self):
        self.admin = make_user("+971501000204", "Admin")
        grant_role(self.admin, Role.ADMIN)
        self.seller = make_user("+971501000205", "Seller")
        grant_role(self.seller, Role.SELLER)

    def test_verification_sets_tier_and_limit(self):
        self.client.force_authenticate(user=self.admin)
        response = self.client.post(
            reverse("auth-seller-verify", args=[self.seller.pk]),
            {
                "status": SellerProfile.Status.ACTIVE,
                "tier": SellerProfile.Tier.ESTABLISHED,
                "id_verified": True,
                "address_verified": True,
                "payout_verified": True,
            },
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        profile = self.seller.seller_profile
        profile.refresh_from_db()
        self.assertEqual(profile.tier, SellerProfile.Tier.ESTABLISHED)
        self.assertEqual(profile.active_listing_limit, 50)
        self.assertTrue(profile.id_verified)

    def test_non_staff_cannot_verify(self):
        self.client.force_authenticate(user=self.seller)
        response = self.client.post(
            reverse("auth-seller-verify", args=[self.seller.pk]),
            {"status": SellerProfile.Status.ACTIVE},
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)
