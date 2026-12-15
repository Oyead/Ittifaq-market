import json
import logging
import urllib.error
import urllib.request
from urllib.parse import urlencode

from django.conf import settings

logger = logging.getLogger(__name__)

RESEND_ENDPOINT = "https://api.resend.com/emails"


class EmailError(Exception):
    pass


def _mask_email(email):
    if not email or "@" not in email:
        return "***"
    local, domain = email.rsplit("@", 1)
    prefix = local[:2] if len(local) > 2 else local[:1]
    return f"{prefix}***@{domain}"


def _send_email(*, to, subject, text, html):
    api_key = getattr(settings, "RESEND_API_KEY", "")
    if not api_key:
        logger.error("Resend API key is not configured; email not sent to %s", _mask_email(to))
        raise EmailError("Email provider is not configured")

    payload = {
        "from": getattr(settings, "PASSWORD_RESET_FROM_EMAIL", ""),
        "to": [to],
        "subject": subject,
        "text": text,
        "html": html,
    }
    request = urllib.request.Request(
        RESEND_ENDPOINT,
        data=json.dumps(payload).encode("utf-8"),
        headers={
            "Authorization": f"Bearer {api_key}",
            "Content-Type": "application/json",
            "User-Agent": "ittifaq-password-reset/1.0",
        },
        method="POST",
    )
    try:
        with urllib.request.urlopen(request, timeout=10) as response:
            body = json.loads(response.read().decode("utf-8") or "{}")
        if body.get("id"):
            logger.info(
                "Email queued for %s (provider id %s)", _mask_email(to), body["id"]
            )
        return body
    except urllib.error.HTTPError as exc:
        detail = exc.read().decode(errors="replace")[:200]
        logger.error(
            "Resend request failed for %s: HTTP %s %s",
            _mask_email(to),
            exc.code,
            detail,
        )
        raise EmailError("Could not send email") from exc
    except EmailError:
        raise
    except Exception as exc:
        logger.exception("Resend request failed for %s", _mask_email(to))
        raise EmailError("Could not send email") from exc


def send_password_reset_email(email, raw_token):
    query = urlencode({"token": raw_token})
    link = f"{settings.FRONTEND_BASE_URL}/reset-password?{query}"
    minutes = max(1, int(settings.PASSWORD_RESET_TTL_SECONDS) // 60)
    text = (
        "Reset your Ittifaq password.\n\n"
        f"Open this link within {minutes} minutes: {link}\n\n"
        "If you did not request this, you can ignore this email."
    )
    html = (
        "<div style=\"font-family:Arial,sans-serif;line-height:1.6;color:#2b2f36\">"
        "<h1 style=\"font-size:22px\">Reset your Ittifaq password</h1>"
        f"<p>Open this link within {minutes} minutes to choose a new password.</p>"
        f"<p><a href=\"{link}\" style=\"color:#a4581f;font-weight:bold\">Reset password</a></p>"
        "<p>If you did not request this, you can ignore this email.</p>"
        "</div>"
    )
    return _send_email(
        to=email,
        subject="Reset your Ittifaq password",
        text=text,
        html=html,
    )


def send_password_changed_email(email):
    text = (
        "Your Ittifaq password was changed.\n\n"
        "If this was not you, contact support immediately."
    )
    html = (
        "<div style=\"font-family:Arial,sans-serif;line-height:1.6;color:#2b2f36\">"
        "<h1 style=\"font-size:22px\">Password changed</h1>"
        "<p>Your Ittifaq password was changed successfully.</p>"
        "<p>If this was not you, contact support immediately.</p>"
        "</div>"
    )
    return _send_email(
        to=email,
        subject="Your Ittifaq password was changed",
        text=text,
        html=html,
    )
