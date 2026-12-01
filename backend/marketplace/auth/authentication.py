import jwt
from django.conf import settings
from django.utils import timezone
from rest_framework.authentication import (
    BaseAuthentication,
    SessionAuthentication,
    get_authorization_header,
)
from rest_framework.exceptions import AuthenticationFailed

from marketplace.auth.jwt_keys import get_public_key_by_kid
from marketplace.models import RefreshTokenFamily
from marketplace.models.user import User


SESSION_TOKEN_VERSION_KEY = "auth_token_version"


class VersionedSessionAuthentication(SessionAuthentication):
    def authenticate(self, request):
        result = super().authenticate(request)
        if result is None:
            return None
        user, _ = result
        expected = request.session.get(SESSION_TOKEN_VERSION_KEY)
        if expected is None:
            raise AuthenticationFailed("Session has been invalidated")
        try:
            expected = int(expected)
        except (TypeError, ValueError):
            raise AuthenticationFailed("Session has been invalidated") from None
        if expected != int(user.token_version):
            raise AuthenticationFailed("Session has been invalidated")
        return result


class JWTAuthentication(BaseAuthentication):
    keyword = "bearer"

    def authenticate(self, request):
        header = get_authorization_header(request).split()
        if not header:
            return None
        if header[0].lower() != self.keyword.encode("ascii"):
            return None
        if len(header) != 2:
            raise AuthenticationFailed("Invalid Authorization header")

        try:
            raw_token = header[1].decode("ascii")
        except UnicodeDecodeError as exc:
            raise AuthenticationFailed("Invalid Authorization header") from exc

        payload = self._decode(raw_token)
        user = self._load_user(payload)
        if getattr(settings, "JWT_CHECK_REVOCATION", True):
            self._check_session(payload)
        return user, payload

    def _decode(self, raw_token):
        try:
            header = jwt.get_unverified_header(raw_token)
        except jwt.PyJWTError as exc:
            raise AuthenticationFailed("Invalid access token") from exc

        kid = header.get("kid")
        if not kid:
            raise AuthenticationFailed("Access token is missing a key id")
        public_key = get_public_key_by_kid(kid)
        if public_key is None:
            raise AuthenticationFailed("Unknown signing key")

        try:
            payload = jwt.decode(
                raw_token,
                key=public_key,
                algorithms=[settings.JWT_ALGORITHM],
                audience=settings.JWT_AUDIENCE,
                issuer=settings.JWT_ISSUER,
                leeway=int(settings.JWT_LEEWAY_SECONDS),
                options={
                    "require": ["exp", "iat", "sub", "iss", "aud", "sid", "tv", "typ"]
                },
            )
        except jwt.PyJWTError as exc:
            raise AuthenticationFailed("Invalid or expired access token") from exc

        if payload.get("typ") != "access":
            raise AuthenticationFailed("Invalid access token type")
        return payload

    def _load_user(self, payload):
        try:
            user_id = int(payload["sub"])
            token_version = int(payload["tv"])
        except (KeyError, TypeError, ValueError) as exc:
            raise AuthenticationFailed("Invalid access token claims") from exc

        user = User.objects.filter(pk=user_id).first()
        if user is None or not user.is_active:
            raise AuthenticationFailed("User is inactive or does not exist")
        if token_version != user.token_version:
            raise AuthenticationFailed("Session has been invalidated")
        return user

    def _check_session(self, payload):
        try:
            family_id = payload["sid"]
        except KeyError as exc:
            raise AuthenticationFailed("Access token is missing a session") from exc
        family = (
            RefreshTokenFamily.objects.filter(pk=family_id)
            .values_list("revoked_at", "absolute_expires_at")
            .first()
        )
        if family is None:
            raise AuthenticationFailed("Session has been revoked")
        revoked_at, absolute_expires_at = family
        if revoked_at is not None or absolute_expires_at <= timezone.now():
            raise AuthenticationFailed("Session has been revoked")
