from django.test import TestCase

from marketplace.models import Role, SellerProfile, User


class ModelMetadataTests(TestCase):
    def test_user_table_name(self):
        self.assertEqual(User._meta.db_table, "users")

    def test_phone_is_normalized_to_e164(self):
        user = User.objects.create_user(phone="+20 100 123 4567", user_name="Test")
        self.assertEqual(user.phone, "+201001234567")

    def test_local_phone_uses_default_region(self):
        user = User.objects.create_user(phone="01001234567", user_name="Test")
        self.assertEqual(user.phone, "+201001234567")

    def test_new_user_gets_buyer_role_and_seller_profile(self):
        user = User.objects.create_user(phone="+201001000301", user_name="Test")
        self.assertTrue(user.has_role(Role.BUYER))
        self.assertIsNotNone(user.seller_profile)
        self.assertEqual(user.seller_profile.tier, SellerProfile.Tier.NEW)

    def test_password_is_hashed(self):
        user = User.objects.create_user(
            phone="+201001000302", user_name="Test", password="Str0ngPassw0rd!"
        )
        self.assertNotEqual(user.password, "Str0ngPassw0rd!")
        self.assertTrue(user.check_password("Str0ngPassw0rd!"))

    def test_otp_only_user_has_unusable_password(self):
        user = User.objects.create_user(phone="+201001000303", user_name="Test")
        self.assertFalse(user.has_usable_password())
