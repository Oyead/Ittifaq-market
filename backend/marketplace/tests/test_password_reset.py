import hashlib
from datetime import timedelta
from unittest.mock import patch

from django.core.cache import cache
from django.test import override_settings
from django.urls import reverse
from django.utils import timezone
from rest_framework import status
from rest_framework.test import APITestCase

from marketplace.auth import tokens
from marketplace.models import AuditEvent, PasswordResetToken, RefreshTokenFamily, User


@override_settings(
    RESEND_API_KEY="test-key",
    PASSWORD_RESET_FROM_EMAIL="Ittifaq <reset@example.com>",
    FRONTEND_BASE_URL="http://localhost:3000",
    PASSWORD_RESET_TTL_SECONDS=1800,
)
class PasswordResetTests(APITestCase):
    password = "Str0ngPassw0rd!"
    new_password = "N3wStr0ngPassw0rd!"

    def setUp(self):
        cache.clear()
        self.user = User.objects.create_user(
            phone="+201001000777",
            user_email="reset-user@example.com",
            user_name="Reset User",
            password=self.password,
        )

    def request_reset(self, email="reset-user@example.com"):
        return self.client.post(
            reverse("auth-password-reset-request"), {"email": email}, format="json"
        )

    def confirm_reset(self, token, password=None):
        return self.client.post(
            reverse("auth-password-reset-confirm"),
            {"token": token, "password": password or self.new_password},
            format="json",
        )

    @patch("marketplace.auth.services.send_password_changed_email")
    @patch("marketplace.auth.services.send_password_reset_email")
    def test_request_creates_hashed_token_and_sends_email(self, send_reset, _send_changed):
        response = self.request_reset()
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(
            response.data["detail"],
            "If an account exists for that email, a password reset link has been sent.",
        )

        reset = PasswordResetToken.objects.get(user=self.user)
        raw_token = send_reset.call_args.args[1]
        self.assertEqual(
            reset.token_hash, hashlib.sha256(raw_token.encode("utf-8")).hexdigest()
        )
        self.assertNotEqual(reset.token_hash, raw_token)
        self.assertNotIn(raw_token, reset.token_hash)
        self.assertIsNone(reset.used_at)
        self.assertIsNone(reset.revoked_at)
        self.assertGreater(reset.expires_at, timezone.now())
        self.assertTrue(
            AuditEvent.objects.filter(
                action="auth.password_reset_requested", actor=self.user
            ).exists()
        )

    @patch("marketplace.auth.services.send_password_reset_email")
    def test_unknown_email_returns_same_message_without_token(self, send_reset):
        response = self.request_reset("nobody@example.com")
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(
            response.data["detail"],
            "If an account exists for that email, a password reset link has been sent.",
        )
        self.assertEqual(PasswordResetToken.objects.count(), 0)
        send_reset.assert_not_called()
        self.assertTrue(
            AuditEvent.objects.filter(
                action="auth.password_reset_requested",
                actor__isnull=True,
                metadata__account_found=False,
            ).exists()
        )

    @patch("marketplace.auth.services.send_password_changed_email")
    @patch("marketplace.auth.services.send_password_reset_email")
    def test_confirm_changes_password_and_revokes_sessions(self, send_reset, send_changed):
        login = self.client.post(
            reverse("auth-password-login"),
            {"identifier": self.user.user_email, "password": self.password},
            format="json",
        )
        self.assertEqual(login.status_code, status.HTTP_200_OK)
        old_version = self.user.token_version

        self.request_reset()
        raw_token = send_reset.call_args.args[1]
        response = self.confirm_reset(raw_token)
        self.assertEqual(response.status_code, status.HTTP_200_OK)

        self.user.refresh_from_db()
        self.assertTrue(self.user.check_password(self.new_password))
        self.assertEqual(self.user.token_version, old_version + 1)
        self.assertEqual(
            RefreshTokenFamily.objects.filter(
                user=self.user, revoked_at__isnull=True
            ).count(),
            0,
        )
        reset = PasswordResetToken.objects.get(user=self.user)
        self.assertIsNotNone(reset.used_at)
        send_changed.assert_called_once_with(self.user.user_email)
        self.assertTrue(
            AuditEvent.objects.filter(
                action="auth.password_reset_completed", actor=self.user
            ).exists()
        )

    @patch("marketplace.auth.services.send_password_changed_email")
    @patch("marketplace.auth.services.send_password_reset_email")
    def test_token_is_single_use(self, send_reset, _send_changed):
        self.request_reset()
        raw_token = send_reset.call_args.args[1]
        self.assertEqual(self.confirm_reset(raw_token).status_code, status.HTTP_200_OK)
        second = self.confirm_reset(raw_token)
        self.assertEqual(second.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(second.data["detail"], "Invalid or expired reset link")

    @patch("marketplace.auth.services.send_password_reset_email")
    def test_expired_token_is_rejected(self, send_reset):
        self.request_reset()
        raw_token = send_reset.call_args.args[1]
        PasswordResetToken.objects.filter(user=self.user).update(
            expires_at=timezone.now() - timedelta(seconds=1)
        )
        response = self.confirm_reset(raw_token)
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(response.data["detail"], "Invalid or expired reset link")
        self.user.refresh_from_db()
        self.assertTrue(self.user.check_password(self.password))

    @patch("marketplace.auth.services.send_password_reset_email")
    def test_weak_password_is_rejected(self, send_reset):
        self.request_reset()
        raw_token = send_reset.call_args.args[1]
        response = self.confirm_reset(raw_token, password="short")
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        reset = PasswordResetToken.objects.get(user=self.user)
        self.assertIsNone(reset.used_at)
        self.assertTrue(
            AuditEvent.objects.filter(
                action="auth.password_reset_failed",
                actor=self.user,
                metadata__reason="weak_password",
            ).exists()
        )

    @patch("marketplace.auth.services.send_password_reset_email")
    def test_password_requires_uppercase_and_number(self, send_reset):
        self.request_reset()
        raw_token = send_reset.call_args.args[1]
        for bad_password in ("lowercase1", "UPPERCASE"):
            response = self.confirm_reset(raw_token, password=bad_password)
            self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
            self.assertIn("uppercase letter and one number", response.data["detail"])
        reset = PasswordResetToken.objects.get(user=self.user)
        self.assertIsNone(reset.used_at)

    @patch("marketplace.auth.services.send_password_reset_email")
    def test_new_password_cannot_match_current_password(self, send_reset):
        self.request_reset()
        raw_token = send_reset.call_args.args[1]
        response = self.confirm_reset(raw_token, password=self.password)
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(
            response.data["detail"],
            "New password must be different from your current password.",
        )
        reset = PasswordResetToken.objects.get(user=self.user)
        self.assertIsNone(reset.used_at)
        self.assertTrue(
            AuditEvent.objects.filter(
                action="auth.password_reset_failed",
                actor=self.user,
                metadata__reason="same_as_current",
            ).exists()
        )

    @patch("marketplace.auth.services.send_password_reset_email")
    def test_new_request_revokes_previous_unused_token(self, send_reset):
        self.request_reset()
        first = PasswordResetToken.objects.get(user=self.user)
        cache.clear()
        self.request_reset()
        first.refresh_from_db()
        second = PasswordResetToken.objects.get(
            user=self.user, revoked_at__isnull=True
        )
        self.assertIsNotNone(first.revoked_at)
        self.assertNotEqual(first.pk, second.pk)
        self.assertEqual(send_reset.call_count, 2)

    def test_confirm_rejects_missing_token(self):
        response = self.client.post(
            reverse("auth-password-reset-confirm"),
            {"token": "too-short", "password": self.new_password},
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_revoke_all_helper_increments_token_version(self):
        old_version = self.user.token_version
        tokens.revoke_all(self.user, RefreshTokenFamily.RevokedReason.PASSWORD_CHANGED)
        self.user.refresh_from_db()
        self.assertEqual(self.user.token_version, old_version + 1)
