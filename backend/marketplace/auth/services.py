import hashlib
import json
import logging
import re
import secrets
import urllib.error
import urllib.request
from datetime import timedelta

from django.conf import settings
from django.contrib.auth.password_validation import validate_password
from django.core.cache import cache
from django.core.exceptions import ValidationError
from django.db import transaction
from django.utils import timezone

from marketplace.models import (
    AuditEvent,
    PasswordResetToken,
    PhoneOTP,
    Role,
    User,
    grant_role,
)
from marketplace.services.email_service import EmailError, send_password_changed_email, send_password_reset_email

logger = logging.getLogger(__name__)

PASSWORD_PATTERN = re.compile(r"^(?=.{8,}$)(?=.*[A-Z])(?=.*\d).*$")
PASSWORD_RULE_MESSAGE = (
    "Password must be at least 8 characters and include at least one uppercase "
    "letter and one number."
)


def validate_password_policy(password, user=None):
    if not PASSWORD_PATTERN.match(password or ""):
        raise ValidationError(PASSWORD_RULE_MESSAGE, code="password_policy")
    validate_password(password, user)


class OTPError(Exception):
    pass


def _normalize(phone):
    try:
        return User.objects.normalize_phone(phone)
    except ValueError as exc:
        raise OTPError(str(exc)) from exc


def _rate_limit_key(phone, scope):
    return f"auth:{scope}:{phone}"


def _mask_phone(phone):
    if not phone or len(phone) < 4:
        return "***"
    return f"{phone[:-4]}***"


def _check_rate_limit(phone, scope, limit, window):
    key = _rate_limit_key(phone, scope)
    if cache.add(key, 1, window):
        return
    try:
        count = cache.incr(key)
    except ValueError:
        cache.set(key, 1, window)
        return
    if count > limit:
        raise OTPError("Too many attempts. Please try again later.")


def send_otp(phone, code):
    api_key = getattr(settings, "TEXTBEE_API_KEY", "")
    if not api_key:
        if getattr(settings, "OTP_DEV_REVEAL", settings.DEBUG):
            logger.info(
                "OTP for %s: %s (dev, SMS provider not configured)", phone, code
            )
            return
        logger.error("SMS provider not configured; OTP not sent for %s", _mask_phone(phone))
        raise OTPError("Could not send verification code")

    base_url = getattr(settings, "TEXTBEE_BASE_URL", "https://api.textbee.dev/api/v1")
    payload = {
        "recipients": [phone],
        "message": (
            f"Your Ittifaq verification code is {code}. "
            f"It expires in {settings.OTP_TTL_SECONDS // 60} minutes. Do not share it."
        ),
    }
    device_id = getattr(settings, "TEXTBEE_DEVICE_ID", "")
    if device_id:
        payload["deviceId"] = device_id

    request = urllib.request.Request(
        f"{base_url.rstrip('/')}/gateway/send-sms",
        data=json.dumps(payload).encode(),
        headers={
            "Content-Type": "application/json",
            "x-api-key": api_key,
        },
        method="POST",
    )
    try:
        with urllib.request.urlopen(request, timeout=10) as response:
            body = json.loads(response.read().decode() or "{}")
        data = body.get("data", {})
        if data.get("success") is False:
            raise OTPError("SMS provider rejected the request")
        logger.info(
            "OTP SMS queued for %s (batch %s)",
            _mask_phone(phone),
            data.get("smsBatchId"),
        )
    except urllib.error.HTTPError as exc:
        detail = exc.read().decode(errors="replace")[:200]
        logger.error(
            "TextBee send failed for %s: HTTP %s %s",
            _mask_phone(phone),
            exc.code,
            detail,
        )
        raise OTPError("Could not send verification code") from exc
    except OTPError:
        raise
    except Exception as exc:
        logger.exception("TextBee send failed for %s", _mask_phone(phone))
        raise OTPError("Could not send verification code") from exc


def request_otp(phone):
    phone = _normalize(phone)
    _check_rate_limit(phone, "request", 5, 300)
    code = f"{secrets.randbelow(100_000_000):08d}"
    otp = PhoneOTP.issue(phone, code, ttl_seconds=settings.OTP_TTL_SECONDS)
    try:
        send_otp(phone, code)
    except OTPError:
        otp.consume()
        raise
    result = {"phone": phone, "ttl": settings.OTP_TTL_SECONDS}
    if getattr(settings, "OTP_DEV_REVEAL", False):
        result["dev_code"] = code
    return result


def _consume_otp(phone, code):
    otp = (
        PhoneOTP.objects.filter(phone=phone, consumed_at__isnull=True)
        .order_by("-created_at")
        .first()
    )
    if not otp or otp.is_expired:
        raise OTPError("Invalid or expired code")
    if otp.attempts >= settings.OTP_MAX_ATTEMPTS:
        raise OTPError("Too many attempts. Request a new code.")
    if not otp.verify_code(code):
        otp.attempts += 1
        otp.save(update_fields=["attempts"])
        raise OTPError("Invalid or expired code")
    otp.consume()
    return otp


def register_user(*, user_name, user_email, password, phone):
    phone = _normalize(phone)
    email = User.objects.normalize_email(user_email)
    if User.objects.filter(phone=phone).exists():
        raise OTPError("Phone number is already in use")
    if User.objects.filter(user_email__iexact=email).exists():
        raise OTPError("Email is already in use")
    try:
        validate_password_policy(
            password, User(phone=phone, user_name=user_name, user_email=email)
        )
    except ValidationError as exc:
        raise OTPError("; ".join(exc.messages)) from exc

    with transaction.atomic():
        user = User.objects.create_user(
            phone=phone,
            user_name=user_name.strip(),
            user_email=email,
            password=password,
        )
        grant_role(user, Role.BUYER, reason="Email registration")
    return user


def verify_phone(request, code):
    user = request.user
    if not user or not user.is_authenticated:
        raise OTPError("Authentication is required")
    phone = user.phone
    _check_rate_limit(phone, "verify", 10, 300)
    _consume_otp(phone, code)
    user.phone_verified_at = timezone.now()
    user.save(update_fields=["phone_verified_at"])
    return user


def set_password(user, password, request=None):
    try:
        validate_password_policy(password, user)
    except ValidationError as exc:
        raise OTPError("; ".join(exc.messages)) from exc
    if user.check_password(password):
        raise OTPError("New password must be different from your current password.")
    user.set_password(password)
    user.save(update_fields=["password"])

    from marketplace.auth import tokens
    from marketplace.models import RefreshTokenFamily

    tokens.revoke_all(user, RefreshTokenFamily.RevokedReason.PASSWORD_CHANGED)

    if request is not None:
        from django.contrib.auth import update_session_auth_hash

        from marketplace.auth.authentication import SESSION_TOKEN_VERSION_KEY

        update_session_auth_hash(request, user)
        request.session[SESSION_TOKEN_VERSION_KEY] = user.token_version
    return user


def authenticate_password(identifier, password):
    from django.contrib.auth import authenticate

    return authenticate(username=identifier, password=password)


def seller_tier_limit(user):
    profile = getattr(user, "seller_profile", None)
    if not profile:
        return 0
    return profile.active_listing_limit


def _password_reset_email_hash(email):
    return hashlib.sha256(email.strip().lower().encode("utf-8")).hexdigest()


def request_password_reset(email):
    normalized = User.objects.normalize_email(email)
    email_hash = _password_reset_email_hash(normalized)
    user = User.objects.filter(user_email__iexact=normalized).first()

    AuditEvent.objects.create(
        actor=user,
        action="auth.password_reset_requested",
        target_type="user",
        target_id=str(user.pk) if user else "",
        metadata={"email_hash": email_hash, "account_found": bool(user)},
    )

    rate_key = f"auth:password_reset:{email_hash}"
    if cache.get(rate_key):
        return
    cache.set(rate_key, 1, 300)

    if not user or not user.is_active or not user.user_email:
        return

    raw_token = secrets.token_urlsafe(32)
    token_hash = hashlib.sha256(raw_token.encode("utf-8")).hexdigest()
    now = timezone.now()
    with transaction.atomic():
        PasswordResetToken.objects.filter(
            user=user, used_at__isnull=True, revoked_at__isnull=True
        ).update(revoked_at=now)
        reset = PasswordResetToken.objects.create(
            user=user,
            token_hash=token_hash,
            expires_at=now
            + timedelta(seconds=int(settings.PASSWORD_RESET_TTL_SECONDS)),
        )

    try:
        send_password_reset_email(user.user_email, raw_token)
    except EmailError:
        reset.revoked_at = timezone.now()
        reset.save(update_fields=["revoked_at"])
        logger.error("Password reset email failed for user %s", user.pk)


def confirm_password_reset(raw_token, password):
    token_hash = hashlib.sha256(raw_token.encode("utf-8")).hexdigest()
    now = timezone.now()
    failure = None
    failed_user = None

    try:
        with transaction.atomic():
            reset = (
                PasswordResetToken.objects.select_for_update()
                .filter(token_hash=token_hash)
                .first()
            )
            if (
                reset is None
                or reset.used_at is not None
                or reset.revoked_at is not None
                or reset.expires_at <= now
            ):
                failure = "invalid_or_expired"
                raise OTPError("Invalid or expired reset link")

            user = User.objects.select_for_update().get(pk=reset.user_id)
            try:
                validate_password_policy(password, user)
            except ValidationError as exc:
                failure = "weak_password"
                failed_user = user
                raise OTPError("; ".join(exc.messages)) from exc

            if user.check_password(password):
                failure = "same_as_current"
                failed_user = user
                raise OTPError("New password must be different from your current password.")

            user.set_password(password)
            user.save(update_fields=["password"])
            reset.used_at = now
            reset.save(update_fields=["used_at"])
            PasswordResetToken.objects.filter(
                user=user, used_at__isnull=True, revoked_at__isnull=True
            ).exclude(pk=reset.pk).update(revoked_at=now)

            from marketplace.auth import tokens
            from marketplace.models import RefreshTokenFamily

            tokens.revoke_all(user, RefreshTokenFamily.RevokedReason.PASSWORD_CHANGED)
            AuditEvent.objects.create(
                actor=user,
                action="auth.password_reset_completed",
                target_type="user",
                target_id=str(user.pk),
                metadata={"token_id": str(reset.pk)},
            )
    except OTPError:
        AuditEvent.objects.create(
            actor=failed_user,
            action="auth.password_reset_failed",
            target_type="user" if failed_user else "password_reset",
            target_id=str(failed_user.pk) if failed_user else "",
            metadata={"reason": failure or "invalid_or_expired"},
        )
        raise

    if user.user_email:
        try:
            send_password_changed_email(user.user_email)
        except EmailError:
            logger.error("Password changed email failed for user %s", user.pk)
    return user
