import base64
import hashlib
import ipaddress
import secrets
import time
import uuid
from datetime import timedelta
from urllib.parse import urlsplit

import jwt
from cryptography.fernet import Fernet, InvalidToken
from django.conf import settings
from django.core.cache import cache
from django.db import transaction
from django.db.models import F
from django.utils import timezone

from marketplace.auth.jwt_keys import get_active_keypair
from marketplace.models import RefreshToken, RefreshTokenFamily
from marketplace.models.user import User


class RefreshError(Exception):
    pass


_FERNET = None


def _fernet():
    global _FERNET
    if _FERNET is None:
        digest = hashlib.sha256(
            f"{settings.SECRET_KEY}:refresh-grace".encode()
        ).digest()
        _FERNET = Fernet(base64.urlsafe_b64encode(digest))
    return _FERNET


def hash_refresh_token(raw_token):
    return hashlib.sha256(raw_token.encode("utf-8")).hexdigest()


def generate_refresh_token():
    return secrets.token_urlsafe(48)


def _grace_key(token_hash):
    return f"refresh:grace:{token_hash}"


def _grace_store(token_hash, raw_token):
    ttl = int(settings.JWT_REFRESH_GRACE_SECONDS)
    if ttl <= 0:
        return
    wrapped = _fernet().encrypt(raw_token.encode("utf-8")).decode("ascii")
    cache.set(_grace_key(token_hash), wrapped, ttl)


def _grace_read(token_hash):
    wrapped = cache.get(_grace_key(token_hash))
    if not wrapped:
        return None
    try:
        return _fernet().decrypt(wrapped.encode("ascii")).decode("utf-8")
    except (InvalidToken, ValueError):
        return None


def _user_agent(request):
    return (request.META.get("HTTP_USER_AGENT") or "")[:512]


def _client_ip(request):
    forwarded = request.META.get("HTTP_X_FORWARDED_FOR")
    remote = request.META.get("REMOTE_ADDR")
    try:
        num_proxies = int(getattr(settings, "NUM_PROXIES", 0))
    except (TypeError, ValueError):
        num_proxies = 0
    if forwarded and num_proxies > 0:
        parts = [part.strip() for part in forwarded.split(",") if part.strip()]
        candidate = parts[-min(num_proxies, len(parts))] if parts else remote
    else:
        candidate = remote
    if not candidate:
        return None
    try:
        return str(ipaddress.ip_address(candidate))
    except ValueError:
        return None


def _ua_matches(token, request):
    return (token.user_agent or "") == _user_agent(request)


def issue_access_token(user, family_id):
    private_key, _, kid = get_active_keypair()
    now = int(time.time())
    payload = {
        "sub": str(user.pk),
        "sid": str(family_id),
        "tv": int(user.token_version),
        "iss": settings.JWT_ISSUER,
        "aud": settings.JWT_AUDIENCE,
        "iat": now,
        "exp": now + int(settings.JWT_ACCESS_TTL_SECONDS),
        "jti": uuid.uuid4().hex,
        "typ": "access",
    }
    return jwt.encode(
        payload,
        private_key,
        algorithm=settings.JWT_ALGORITHM,
        headers={"kid": kid, "typ": "JWT"},
    )


def _refresh_expiry(now, family):
    requested = now + timedelta(seconds=int(settings.JWT_REFRESH_TTL_SECONDS))
    return min(requested, family.absolute_expires_at)


def create_session(user, request):
    now = timezone.now()
    family = RefreshTokenFamily.objects.create(
        user=user,
        absolute_expires_at=now
        + timedelta(seconds=int(settings.JWT_REFRESH_ABSOLUTE_TTL_SECONDS)),
    )
    raw_token = generate_refresh_token()
    RefreshToken.objects.create(
        family=family,
        user=user,
        token_hash=hash_refresh_token(raw_token),
        expires_at=_refresh_expiry(now, family),
        user_agent=_user_agent(request),
        ip_address=_client_ip(request),
    )
    return issue_access_token(user, family.id), raw_token, family


def _current_user(token):
    return User.objects.only("user_id", "token_version").get(pk=token.user_id)


def read_session(raw_token):
    """Validate a refresh cookie without rotating it.

    Used for server-side session bootstrap (SSR). Returns (access_token, user)
    or raises RefreshError. Does not mutate token state, so it is safe to call
    from a Server Component render that cannot persist rotated Set-Cookie.
    """
    token_hash = hash_refresh_token(raw_token)
    now = timezone.now()
    token = RefreshToken.objects.filter(token_hash=token_hash).first()
    if token is None:
        raise RefreshError("Invalid refresh token")

    family = RefreshTokenFamily.objects.filter(pk=token.family_id).first()
    if family is None or family.revoked_at is not None:
        raise RefreshError("Session has been revoked")
    if family.absolute_expires_at <= now:
        raise RefreshError("Session has expired")

    # Accept the current token, or a just-rotated token still within grace
    # (benign replay window), but never a reused/expired token.
    if token.revoked_at is not None:
        grace = int(settings.JWT_REFRESH_GRACE_SECONDS)
        benign = (
            token.revoked_reason == RefreshTokenFamily.RevokedReason.ROTATED
            and grace > 0
            and (now - token.revoked_at).total_seconds() <= grace
        )
        if not benign:
            raise RefreshError("Refresh token has already been used")
    elif token.expires_at <= now:
        raise RefreshError("Refresh token has expired")

    user = User.objects.get(pk=token.user_id)
    return issue_access_token(user, family.id), user


def _revoke_family_locked(family, reason, now=None):
    now = now or timezone.now()
    if family.revoked_at is None:
        family.revoked_at = now
        family.revoked_reason = reason
        family.save(update_fields=["revoked_at", "revoked_reason"])
    RefreshToken.objects.filter(
        family=family, revoked_at__isnull=True
    ).update(revoked_at=now, revoked_reason=reason)


def rotate_refresh(raw_token, request):
    token_hash = hash_refresh_token(raw_token)
    now = timezone.now()
    new_raw = None
    family = None
    result = None
    reuse_detected = False

    with transaction.atomic():
        token = (
            RefreshToken.objects.select_for_update()
            .filter(token_hash=token_hash)
            .first()
        )
        if token is None:
            raise RefreshError("Invalid refresh token")

        family = RefreshTokenFamily.objects.select_for_update().get(pk=token.family_id)
        if family.revoked_at is not None:
            raise RefreshError("Session has been revoked")
        if family.absolute_expires_at <= now:
            raise RefreshError("Session has expired")

        if token.revoked_at is not None:
            grace = int(settings.JWT_REFRESH_GRACE_SECONDS)
            benign = (
                token.revoked_reason == RefreshTokenFamily.RevokedReason.ROTATED
                and grace > 0
                and (now - token.revoked_at).total_seconds() <= grace
                and _ua_matches(token, request)
            )
            if benign:
                cached = _grace_read(token_hash)
                if cached:
                    user = _current_user(token)
                    result = (issue_access_token(user, family.id), cached, family)
                else:
                    raise RefreshError("Refresh token has already been used")
            else:
                _revoke_family_locked(
                    family, RefreshTokenFamily.RevokedReason.REUSE_DETECTED, now
                )
                reuse_detected = True
        elif token.expires_at <= now:
            raise RefreshError("Refresh token has expired")
        else:
            user = _current_user(token)
            new_raw = generate_refresh_token()
            new_token = RefreshToken.objects.create(
                family=family,
                user=user,
                token_hash=hash_refresh_token(new_raw),
                expires_at=_refresh_expiry(now, family),
                user_agent=_user_agent(request),
                ip_address=_client_ip(request),
            )
            token.revoked_at = now
            token.revoked_reason = RefreshTokenFamily.RevokedReason.ROTATED
            token.replaced_by = new_token
            token.save(
                update_fields=["revoked_at", "revoked_reason", "replaced_by"]
            )
            result = (issue_access_token(user, family.id), new_raw, family)

    if reuse_detected:
        raise RefreshError("Refresh token reuse detected")
    if new_raw is not None:
        _grace_store(token_hash, new_raw)
    return result


def revoke_family(family_id, reason):
    now = timezone.now()
    with transaction.atomic():
        family = (
            RefreshTokenFamily.objects.select_for_update()
            .filter(pk=family_id)
            .first()
        )
        if family is None:
            return None
        _revoke_family_locked(family, reason, now)
        return family


def revoke_family_for_raw_token(raw_token, reason):
    if not raw_token:
        return None
    token = (
        RefreshToken.objects.filter(token_hash=hash_refresh_token(raw_token))
        .only("family_id")
        .first()
    )
    if token is None:
        return None
    return revoke_family(token.family_id, reason)


def revoke_all(user, reason):
    now = timezone.now()
    with transaction.atomic():
        family_ids = list(
            RefreshTokenFamily.objects.select_for_update()
            .filter(user=user, revoked_at__isnull=True)
            .values_list("id", flat=True)
        )
        if family_ids:
            RefreshTokenFamily.objects.filter(id__in=family_ids).update(
                revoked_at=now, revoked_reason=reason
            )
            RefreshToken.objects.filter(
                family_id__in=family_ids, revoked_at__isnull=True
            ).update(revoked_at=now, revoked_reason=reason)
        User.objects.filter(pk=user.pk).update(token_version=F("token_version") + 1)
    user.refresh_from_db(fields=["token_version"])
    return len(family_ids)


def set_refresh_cookie(response, raw_token):
    response.set_cookie(
        settings.REFRESH_COOKIE_NAME,
        raw_token,
        max_age=int(settings.JWT_REFRESH_TTL_SECONDS),
        path=settings.REFRESH_COOKIE_PATH,
        httponly=True,
        secure=settings.REFRESH_COOKIE_SECURE,
        samesite=settings.REFRESH_COOKIE_SAMESITE,
    )
    return response


def clear_refresh_cookie(response):
    response.delete_cookie(
        settings.REFRESH_COOKIE_NAME,
        path=settings.REFRESH_COOKIE_PATH,
        samesite=settings.REFRESH_COOKIE_SAMESITE,
    )
    return response


def read_refresh_cookie(request):
    return request.COOKIES.get(settings.REFRESH_COOKIE_NAME)


def is_allowed_origin(request):
    origin = request.META.get("HTTP_ORIGIN")
    if not origin:
        referer = request.META.get("HTTP_REFERER")
        if not referer:
            return True
        parsed = urlsplit(referer)
        origin = f"{parsed.scheme}://{parsed.netloc}"
    allowed = set(getattr(settings, "CORS_ALLOWED_ORIGINS", [])) | set(
        getattr(settings, "CSRF_TRUSTED_ORIGINS", [])
    )
    if origin in allowed:
        return True
    parsed = urlsplit(origin)
    if f"{parsed.scheme}://{parsed.netloc}" == f"{request.scheme}://{request.get_host()}":
        return True
    return False
