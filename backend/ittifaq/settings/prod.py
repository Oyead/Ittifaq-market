import os

from .base import *

DEBUG = False
SECRET_KEY = os.environ["DJANGO_SECRET_KEY"]


def _env_list(name):
    return [value.strip() for value in os.environ.get(name, "").split(",") if value.strip()]


vercel_hosts = []
if os.environ.get("VERCEL"):
    vercel_hosts = [
        host.strip().removeprefix("https://").removeprefix("http://").rstrip("/")
        for host in (
            os.environ.get("VERCEL_URL"),
            os.environ.get("VERCEL_BRANCH_URL"),
            os.environ.get("VERCEL_PROJECT_PRODUCTION_URL"),
        )
        if host and host.strip()
    ]
    vercel_hosts.append(".vercel.app")

ALLOWED_HOSTS = list(dict.fromkeys(_env_list("DJANGO_ALLOWED_HOSTS") + vercel_hosts))
CORS_ALLOW_ALL_ORIGINS = False
CORS_ALLOWED_ORIGINS = list(
    dict.fromkeys(
        _env_list("CORS_ALLOWED_ORIGINS")
        + [f"https://{host}" for host in vercel_hosts if not host.startswith(".")]
    )
)
CSRF_TRUSTED_ORIGINS = list(
    dict.fromkeys(
        _env_list("CSRF_TRUSTED_ORIGINS")
        + [f"https://{host}" for host in vercel_hosts if not host.startswith(".")]
    )
)

if REDIS_URL:
    CACHES = {
        "default": {
            "BACKEND": "django.core.cache.backends.redis.RedisCache",
            "LOCATION": REDIS_URL,
            "OPTIONS": {"socket_timeout": 5, "socket_connect_timeout": 5},
        }
    }

SESSION_COOKIE_SECURE = os.environ.get("SESSION_COOKIE_SECURE", "1") == "1"
CSRF_COOKIE_SECURE = os.environ.get("CSRF_COOKIE_SECURE", "1") == "1"
SECURE_SSL_REDIRECT = os.environ.get("SECURE_SSL_REDIRECT", "1") == "1"
if os.environ.get("VERCEL"):
    SECURE_SSL_REDIRECT = False
SECURE_REDIRECT_EXEMPT = [r"^health/$"]
SECURE_CONTENT_TYPE_NOSNIFF = True
SECURE_REFERRER_POLICY = "same-origin"
X_FRAME_OPTIONS = "DENY"
SECURE_HSTS_SECONDS = int(os.environ.get("SECURE_HSTS_SECONDS", "31536000"))
SECURE_HSTS_INCLUDE_SUBDOMAINS = True
SECURE_HSTS_PRELOAD = True

if os.environ.get("VERCEL") or os.environ.get("TRUST_X_FORWARDED_PROTO", "0") == "1":
    SECURE_PROXY_SSL_HEADER = ("HTTP_X_FORWARDED_PROTO", "https")

if os.environ.get("VERCEL"):
    JWT_KEYS_DIR = "/tmp/ittifaq-jwt-keys"
    JWT_ALLOW_EPHEMERAL_KEYS = True
