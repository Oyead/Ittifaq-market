import jwt
from django.conf import settings
from django.core.cache import cache
from django.test import override_settings
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APIClient, APITestCase

from marketplace.auth.jwt_keys import get_public_key_by_kid, get_public_key_map
from marketplace.models import RefreshToken, RefreshTokenFamily, User


@override_settings(TEXTBEE_API_KEY="", OTP_DEV_REVEAL=True)
class JWTAuthTests(APITestCase):
    password = "Str0ngPassw0rd!"

    def setUp(self):
        cache.clear()
        self._counter = 0

    def make_user(self, prefix="jwtuser"):
        self._counter += 1
        n = self._counter
        user = User.objects.create_user(
            phone=f"+97150{n:07d}",
            user_name=f"{prefix}-{n}",
            user_email=f"{prefix}{n}@example.com",
        )
        user.set_password(self.password)
        user.save(update_fields=["password"])
        return user

    def login(self, user, password=None):
        response = self.client.post(
            reverse("auth-password-login"),
            {"identifier": user.user_email, "password": password or self.password},
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        return response

    def auth(self, access_token):
        self.client.cookies.clear()
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {access_token}")

    def cookie_value(self, response=None, name=None):
        cookie_name = name or settings.REFRESH_COOKIE_NAME
        jar = response.cookies if response is not None else self.client.cookies
        self.assertIn(cookie_name, jar)
        return jar[cookie_name].value

    def set_refresh_cookie(self, value):
        self.client.cookies[settings.REFRESH_COOKIE_NAME] = value

    def clear_auth(self):
        self.client.cookies.clear()
        self.client.credentials()

    def test_login_returns_access_token_sets_refresh_cookie_and_bearer_works(self):
        user = self.make_user("login")
        response = self.login(user)

        self.assertIn("accessToken", response.data)
        self.assertIn("user", response.data)
        self.assertNotIn("refreshToken", response.data)
        self.assertNotIn("refresh", response.data)

        cookie = response.cookies[settings.REFRESH_COOKIE_NAME]
        self.assertTrue(cookie.value)
        self.assertTrue(cookie["httponly"])
        self.assertEqual(cookie["path"], "/api/v1/auth")
        self.assertEqual(cookie["samesite"].lower(), "lax")

        self.auth(response.data["accessToken"])
        me = self.client.get(reverse("auth-me"))
        self.assertEqual(me.status_code, status.HTTP_200_OK)
        self.assertEqual(me.data["user_id"], user.pk)

    def test_access_token_claims_and_header(self):
        user = self.make_user("claims")
        response = self.login(user)
        token = response.data["accessToken"]

        header = jwt.get_unverified_header(token)
        self.assertEqual(header.get("alg"), "RS256")
        self.assertEqual(header.get("typ"), "JWT")
        self.assertIn("kid", header)

        public_key = get_public_key_by_kid(header["kid"])
        self.assertIsNotNone(public_key)
        payload = jwt.decode(
            token,
            key=public_key,
            algorithms=["RS256"],
            audience=settings.JWT_AUDIENCE,
            issuer=settings.JWT_ISSUER,
        )

        self.assertEqual(payload["sub"], str(user.pk))
        self.assertEqual(payload["tv"], user.token_version)
        self.assertEqual(payload["typ"], "access")
        self.assertEqual(payload["iss"], settings.JWT_ISSUER)
        self.assertEqual(payload["aud"], settings.JWT_AUDIENCE)
        self.assertIn("sid", payload)
        self.assertIn("iat", payload)
        self.assertIn("exp", payload)
        self.assertIn("jti", payload)
        RefreshTokenFamily.objects.get(pk=payload["sid"], user=user)

    def test_refresh_rotates_token(self):
        user = self.make_user("rotate")
        login_response = self.login(user)
        old_cookie = self.cookie_value(login_response)
        old_access = login_response.data["accessToken"]

        self.clear_auth()
        self.set_refresh_cookie(old_cookie)
        refresh_response = self.client.post(reverse("auth-refresh"))

        self.assertEqual(refresh_response.status_code, status.HTTP_200_OK)
        self.assertIn("accessToken", refresh_response.data)
        self.assertNotEqual(refresh_response.data["accessToken"], old_access)
        new_cookie = self.cookie_value(refresh_response)
        self.assertNotEqual(new_cookie, old_cookie)

        old_token = RefreshToken.objects.get(
            token_hash=__import__("hashlib").sha256(old_cookie.encode()).hexdigest()
        )
        self.assertEqual(old_token.revoked_reason, RefreshTokenFamily.RevokedReason.ROTATED)
        self.assertIsNotNone(old_token.revoked_at)
        self.assertIsNotNone(old_token.replaced_by_id)

    def test_benign_replay_within_grace_returns_successor(self):
        user = self.make_user("grace")
        login_response = self.login(user)
        old_cookie = self.cookie_value(login_response)

        self.clear_auth()
        self.set_refresh_cookie(old_cookie)
        first_refresh = self.client.post(reverse("auth-refresh"))
        self.assertEqual(first_refresh.status_code, status.HTTP_200_OK)
        successor_cookie = self.cookie_value(first_refresh)
        self.assertNotEqual(successor_cookie, old_cookie)

        self.clear_auth()
        self.set_refresh_cookie(old_cookie)
        replay_response = self.client.post(reverse("auth-refresh"))

        self.assertEqual(replay_response.status_code, status.HTTP_200_OK)
        self.assertEqual(self.cookie_value(replay_response), successor_cookie)

        old_token = RefreshToken.objects.get(
            token_hash=__import__("hashlib").sha256(old_cookie.encode()).hexdigest()
        )
        family = RefreshTokenFamily.objects.get(pk=old_token.family_id)
        self.assertIsNone(family.revoked_at)
        self.assertEqual(family.revoked_reason, "")

    @override_settings(JWT_REFRESH_GRACE_SECONDS=0)
    def test_reuse_after_grace_revokes_family_and_rejects_tokens(self):
        user = self.make_user("reuse")
        login_response = self.login(user)
        old_cookie = self.cookie_value(login_response)

        self.clear_auth()
        self.set_refresh_cookie(old_cookie)
        rotation = self.client.post(reverse("auth-refresh"))
        self.assertEqual(rotation.status_code, status.HTTP_200_OK)
        successor_cookie = self.cookie_value(rotation)
        rotated_access = rotation.data["accessToken"]

        self.clear_auth()
        self.set_refresh_cookie(old_cookie)
        replay = self.client.post(reverse("auth-refresh"))
        self.assertEqual(replay.status_code, status.HTTP_401_UNAUTHORIZED)

        old_token = RefreshToken.objects.get(
            token_hash=__import__("hashlib").sha256(old_cookie.encode()).hexdigest()
        )
        family = RefreshTokenFamily.objects.get(pk=old_token.family_id)
        self.assertEqual(family.revoked_reason, RefreshTokenFamily.RevokedReason.REUSE_DETECTED)
        self.assertIsNotNone(family.revoked_at)

        self.clear_auth()
        self.set_refresh_cookie(successor_cookie)
        successor_refresh = self.client.post(reverse("auth-refresh"))
        self.assertEqual(successor_refresh.status_code, status.HTTP_401_UNAUTHORIZED)

        self.clear_auth()
        self.auth(rotated_access)
        me = self.client.get(reverse("auth-me"))
        self.assertIn(me.status_code, [status.HTTP_401_UNAUTHORIZED, status.HTTP_403_FORBIDDEN])
        self.assertNotEqual(me.status_code, status.HTTP_200_OK)

    def test_logout_revokes_family_clears_cookie_and_rejects_tokens(self):
        user = self.make_user("logout")
        login_response = self.login(user)
        access_token = login_response.data["accessToken"]
        refresh_cookie = self.cookie_value(login_response)

        self.clear_auth()
        self.set_refresh_cookie(refresh_cookie)
        logout_response = self.client.post(reverse("auth-logout"))
        self.assertEqual(logout_response.status_code, status.HTTP_204_NO_CONTENT)

        logout_cookie = logout_response.cookies.get(settings.REFRESH_COOKIE_NAME)
        self.assertIsNotNone(logout_cookie)
        self.assertIn(logout_cookie.value, ["", '""'])
        self.assertEqual(int(logout_cookie["max-age"]), 0)

        self.clear_auth()
        self.set_refresh_cookie(refresh_cookie)
        refresh = self.client.post(reverse("auth-refresh"))
        self.assertEqual(refresh.status_code, status.HTTP_401_UNAUTHORIZED)

        self.clear_auth()
        self.auth(access_token)
        me = self.client.get(reverse("auth-me"))
        self.assertIn(me.status_code, [status.HTTP_401_UNAUTHORIZED, status.HTTP_403_FORBIDDEN])

    def test_logout_all_revokes_all_sessions_and_increments_token_version(self):
        user = self.make_user("logoutall")
        first = self.login(user)
        first_access = first.data["accessToken"]
        first_refresh = self.cookie_value(first)

        self.clear_auth()
        second = self.login(user)
        second_access = second.data["accessToken"]
        second_refresh = self.cookie_value(second)

        user.refresh_from_db()
        version_before = user.token_version

        self.clear_auth()
        self.auth(first_access)
        response = self.client.post(reverse("auth-logout-all"))
        self.assertEqual(response.status_code, status.HTTP_204_NO_CONTENT)

        user.refresh_from_db()
        self.assertEqual(user.token_version, version_before + 1)

        for access_token in [first_access, second_access]:
            self.clear_auth()
            self.auth(access_token)
            me = self.client.get(reverse("auth-me"))
            self.assertIn(me.status_code, [status.HTTP_401_UNAUTHORIZED, status.HTTP_403_FORBIDDEN])

        for refresh_cookie in [first_refresh, second_refresh]:
            self.clear_auth()
            self.set_refresh_cookie(refresh_cookie)
            refresh = self.client.post(reverse("auth-refresh"))
            self.assertEqual(refresh.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_password_change_invalidates_tokens_and_old_password(self):
        user = self.make_user("pwchange")
        login_response = self.login(user)
        old_access = login_response.data["accessToken"]
        old_refresh = self.cookie_value(login_response)
        new_password = "N3wPassw0rd!!"

        self.clear_auth()
        self.auth(old_access)
        response = self.client.post(
            reverse("auth-password-set"),
            {"password": new_password},
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertIn("accessToken", response.data)

        self.clear_auth()
        self.auth(old_access)
        me = self.client.get(reverse("auth-me"))
        self.assertIn(me.status_code, [status.HTTP_401_UNAUTHORIZED, status.HTTP_403_FORBIDDEN])

        self.clear_auth()
        self.set_refresh_cookie(old_refresh)
        refresh = self.client.post(reverse("auth-refresh"))
        self.assertEqual(refresh.status_code, status.HTTP_401_UNAUTHORIZED)

        self.clear_auth()
        old_login = self.client.post(
            reverse("auth-password-login"),
            {"identifier": user.user_email, "password": self.password},
            format="json",
        )
        self.assertEqual(old_login.status_code, status.HTTP_400_BAD_REQUEST)

        self.clear_auth()
        new_login = self.client.post(
            reverse("auth-password-login"),
            {"identifier": user.user_email, "password": new_password},
            format="json",
        )
        self.assertEqual(new_login.status_code, status.HTTP_200_OK)

    def test_logout_all_invalidates_other_session_only_clients(self):
        user = self.make_user("sessions")
        other = APIClient()
        other_login = other.post(
            reverse("auth-password-login"),
            {"identifier": user.user_email, "password": self.password},
            format="json",
        )
        self.assertEqual(other_login.status_code, status.HTTP_200_OK)
        self.assertEqual(other.get(reverse("auth-me")).status_code, status.HTTP_200_OK)

        first = self.login(user)
        self.client.credentials(
            HTTP_AUTHORIZATION=f"Bearer {first.data['accessToken']}"
        )
        response = self.client.post(reverse("auth-logout-all"))
        self.assertEqual(response.status_code, status.HTTP_204_NO_CONTENT)

        self.client.credentials()
        self.assertIn(
            self.client.get(reverse("auth-me")).status_code,
            [status.HTTP_401_UNAUTHORIZED, status.HTTP_403_FORBIDDEN],
        )
        self.assertIn(
            other.get(reverse("auth-me")).status_code,
            [status.HTTP_401_UNAUTHORIZED, status.HTTP_403_FORBIDDEN],
        )

    def test_password_change_keeps_current_session_and_drops_other_sessions(self):
        user = self.make_user("pwsessions")
        other = APIClient()
        other_login = other.post(
            reverse("auth-password-login"),
            {"identifier": user.user_email, "password": self.password},
            format="json",
        )
        self.assertEqual(other_login.status_code, status.HTTP_200_OK)
        self.assertEqual(other.get(reverse("auth-me")).status_code, status.HTTP_200_OK)

        first = self.login(user)
        self.client.credentials(
            HTTP_AUTHORIZATION=f"Bearer {first.data['accessToken']}"
        )
        new_password = "N3wPassw0rd!!"
        response = self.client.post(
            reverse("auth-password-set"),
            {"password": new_password},
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK)

        self.client.credentials()
        self.assertEqual(
            self.client.get(reverse("auth-me")).status_code, status.HTTP_200_OK
        )
        self.assertIn(
            other.get(reverse("auth-me")).status_code,
            [status.HTTP_401_UNAUTHORIZED, status.HTTP_403_FORBIDDEN],
        )

    def test_jwks_exposes_public_keys_only(self):
        user = self.make_user("jwks")
        login_response = self.login(user)
        token = login_response.data["accessToken"]
        kid = jwt.get_unverified_header(token)["kid"]

        response = self.client.get(reverse("jwks"))
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        data = response.json()
        self.assertIn("keys", data)
        self.assertTrue(data["keys"])

        kids = []
        for key in data["keys"]:
            self.assertEqual(key.get("kty"), "RSA")
            self.assertIn("kid", key)
            kids.append(key["kid"])
            for private_field in ["d", "p", "q", "dp", "dq", "qi"]:
                self.assertNotIn(private_field, key)

        self.assertIn(kid, kids)
        self.assertTrue(set(get_public_key_map().keys()).issuperset({kid}))

    def test_disallowed_origin_rejected_and_allowed_origin_not_forbidden(self):
        user = self.make_user("origin")
        login_response = self.login(user)
        refresh_cookie = self.cookie_value(login_response)

        self.clear_auth()
        self.set_refresh_cookie(refresh_cookie)
        refresh_forbidden = self.client.post(
            reverse("auth-refresh"), HTTP_ORIGIN="https://evil.example"
        )
        self.assertEqual(refresh_forbidden.status_code, status.HTTP_403_FORBIDDEN)

        self.clear_auth()
        self.set_refresh_cookie(refresh_cookie)
        logout_forbidden = self.client.post(
            reverse("auth-logout"), HTTP_ORIGIN="https://evil.example"
        )
        self.assertEqual(logout_forbidden.status_code, status.HTTP_403_FORBIDDEN)

        self.clear_auth()
        self.set_refresh_cookie(refresh_cookie)
        refresh_allowed = self.client.post(
            reverse("auth-refresh"), HTTP_ORIGIN="http://localhost:3000"
        )
        self.assertNotEqual(refresh_allowed.status_code, status.HTTP_403_FORBIDDEN)

        self.clear_auth()
        self.set_refresh_cookie(self.cookie_value(refresh_allowed))
        logout_allowed = self.client.post(
            reverse("auth-logout"), HTTP_ORIGIN="http://localhost:3000"
        )
        self.assertNotEqual(logout_allowed.status_code, status.HTTP_403_FORBIDDEN)
