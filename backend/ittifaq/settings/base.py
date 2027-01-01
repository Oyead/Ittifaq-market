import os
from pathlib import Path
from urllib.parse import parse_qsl, urlparse

from django.contrib.auth.hashers import Argon2PasswordHasher

BASE_DIR = Path(__file__).resolve().parents[2]


def _load_dotenv(path):
    if not path.exists():
        return
    for line in path.read_text().splitlines():
        line = line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key, value = line.split("=", 1)
        os.environ.setdefault(key.strip(), value.strip().strip('"').strip("'"))


_load_dotenv(BASE_DIR.parent / ".env")

SECRET_KEY = os.environ.get("DJANGO_SECRET_KEY", "dev-secret-key-change-in-production")
DEBUG = os.environ.get("DJANGO_DEBUG", "1") == "1"
ALLOWED_HOSTS = [
    host.strip()
    for host in os.environ.get(
        "DJANGO_ALLOWED_HOSTS", "localhost,127.0.0.1,testserver"
    ).split(",")
    if host.strip()
]

INSTALLED_APPS = [
    "daphne",
    "modeltranslation",
    "django.contrib.admin",
    "django.contrib.auth",
    "django.contrib.contenttypes",
    "django.contrib.sessions",
    "django.contrib.messages",
    "django.contrib.staticfiles",
    "corsheaders",
    "rest_framework",
    "channels",
    "marketplace",
]

MIDDLEWARE = [
    "ittifaq.middleware.BackendTrailingSlashMiddleware",
    "django.middleware.security.SecurityMiddleware",
    "django.contrib.sessions.middleware.SessionMiddleware",
    "corsheaders.middleware.CorsMiddleware",
    "django.middleware.locale.LocaleMiddleware",
    "django.middleware.common.CommonMiddleware",
    "django.middleware.csrf.CsrfViewMiddleware",
    "django.contrib.auth.middleware.AuthenticationMiddleware",
    "django.contrib.messages.middleware.MessageMiddleware",
    "django.middleware.clickjacking.XFrameOptionsMiddleware",
]

ROOT_URLCONF = "ittifaq.urls"

TEMPLATES = [
    {
        "BACKEND": "django.template.backends.django.DjangoTemplates",
        "DIRS": [],
        "APP_DIRS": True,
        "OPTIONS": {
            "context_processors": [
                "django.template.context_processors.request",
                "django.contrib.auth.context_processors.auth",
                "django.contrib.messages.context_processors.messages",
            ],
        },
    }
]

WSGI_APPLICATION = "ittifaq.wsgi.application"
ASGI_APPLICATION = "ittifaq.asgi.application"

database_url = os.environ.get("DATABASE_URL")
if database_url:
    parsed_db = urlparse(database_url)
    db_options = dict(parse_qsl(parsed_db.query))
    db_sslmode = db_options.pop("sslmode", None)
    if db_sslmode is None and parsed_db.hostname not in {"localhost", "127.0.0.1"}:
        db_sslmode = "require"
    if db_sslmode:
        db_options["sslmode"] = db_sslmode
    DATABASES = {
        "default": {
            "ENGINE": "django.db.backends.postgresql",
            "NAME": parsed_db.path.lstrip("/"),
            "USER": parsed_db.username or "",
            "PASSWORD": parsed_db.password or "",
            "HOST": parsed_db.hostname or "",
            "PORT": str(parsed_db.port or "5432"),
            "OPTIONS": db_options,
        }
    }
else:
    DATABASES = {
        "default": {
            "ENGINE": "django.db.backends.postgresql",
            "NAME": os.environ.get("POSTGRES_DB", "ittifaq"),
            "USER": os.environ.get("POSTGRES_USER", "ittifaq"),
            "PASSWORD": os.environ.get("POSTGRES_PASSWORD", ""),
            "HOST": os.environ.get("POSTGRES_HOST", "127.0.0.1"),
            "PORT": os.environ.get("POSTGRES_PORT", "5433"),
        }
    }

DATABASES["default"].update(
    {
        "CONN_MAX_AGE": 60,
        "CONN_HEALTH_CHECKS": True,
        "DISABLE_SERVER_SIDE_CURSORS": True,
    }
)

AUTH_USER_MODEL = "marketplace.User"
AUTHENTICATION_BACKENDS = ["marketplace.auth.backends.EmailOrPhoneBackend"]


class TunedArgon2PasswordHasher(Argon2PasswordHasher):
    memory_cost = 19456
    time_cost = 2
    parallelism = 1


PASSWORD_HASHERS = [
    "ittifaq.settings.base.TunedArgon2PasswordHasher",
    "django.contrib.auth.hashers.PBKDF2PasswordHasher",
    "django.contrib.auth.hashers.PBKDF2SHA1PasswordHasher",
]

AUTH_PASSWORD_VALIDATORS = [
    {
        "NAME": "django.contrib.auth.password_validation.UserAttributeSimilarityValidator"
    },
    {"NAME": "django.contrib.auth.password_validation.MinimumLengthValidator"},
    {"NAME": "django.contrib.auth.password_validation.CommonPasswordValidator"},
    {"NAME": "django.contrib.auth.password_validation.NumericPasswordValidator"},
]

REST_FRAMEWORK = {
    "DEFAULT_AUTHENTICATION_CLASSES": [
        "marketplace.auth.authentication.JWTAuthentication",
        "marketplace.auth.authentication.VersionedSessionAuthentication",
    ],
    "DEFAULT_PERMISSION_CLASSES": [
        "rest_framework.permissions.IsAuthenticated",
    ],
    "DEFAULT_THROTTLE_CLASSES": [
        "rest_framework.throttling.AnonRateThrottle",
        "rest_framework.throttling.UserRateThrottle",
        "rest_framework.throttling.ScopedRateThrottle",
    ],
    "DEFAULT_THROTTLE_RATES": {
        "anon": os.environ.get("THROTTLE_ANON", "120/min"),
        "user": os.environ.get("THROTTLE_USER", "1000/day"),
        "public_read": "120/min",
        "listing_write": "20/min",
        "message_write": "30/min",
        "order_write": "20/min",
        "review_write": "20/min",
        "payment_read": "60/min",
        "auth": "10/min",
        "otp": "5/min",
        "refresh": os.environ.get("THROTTLE_REFRESH", "60/min"),
    },
    "NUM_PROXIES": int(os.environ.get("NUM_PROXIES", "0")),
    "DEFAULT_PAGINATION_CLASS": "marketplace.api.pagination.StandardPagination",
    "PAGE_SIZE": 20,
    "DEFAULT_RENDERER_CLASSES": ["rest_framework.renderers.JSONRenderer"],
}

INTERNAL_API_KEY = os.environ.get("INTERNAL_API_KEY", "")
INTERNAL_API_KEY_HEADER = os.environ.get(
    "INTERNAL_API_KEY_HEADER", "X-Ittifaq-Internal-Key"
)

REDIS_URL = os.environ.get("REDIS_URL", "")
if os.environ.get("VERCEL") and urlparse(REDIS_URL).hostname in {
    "redis",
    "localhost",
    "127.0.0.1",
}:
    REDIS_URL = ""
if REDIS_URL:
    CACHES = {
        "default": {
            "BACKEND": "django.core.cache.backends.redis.RedisCache",
            "LOCATION": REDIS_URL,
            "OPTIONS": {"socket_timeout": 5, "socket_connect_timeout": 5},
        }
    }
    CHANNEL_LAYERS = {
        "default": {
            "BACKEND": "channels_redis.core.RedisChannelLayer",
            "CONFIG": {"hosts": [REDIS_URL]},
        }
    }
else:
    CACHES = {
        "default": {
            "BACKEND": "django.core.cache.backends.locmem.LocMemCache",
            "LOCATION": "ittifaq-default",
        }
    }
    CHANNEL_LAYERS = {
        "default": {"BACKEND": "channels.layers.InMemoryChannelLayer"}
    }

SESSION_ENGINE = "django.contrib.sessions.backends.cached_db"
SESSION_COOKIE_HTTPONLY = True
SESSION_COOKIE_SAMESITE = os.environ.get("SESSION_COOKIE_SAMESITE", "Lax")
SESSION_COOKIE_AGE = int(os.environ.get("SESSION_COOKIE_AGE", "1209600"))
SESSION_COOKIE_SECURE = os.environ.get("SESSION_COOKIE_SECURE", "0" if DEBUG else "1") == "1"
CSRF_COOKIE_HTTPONLY = False
CSRF_COOKIE_SECURE = os.environ.get("CSRF_COOKIE_SECURE", "0" if DEBUG else "1") == "1"
CSRF_TRUSTED_ORIGINS = [
    origin.strip()
    for origin in os.environ.get("CSRF_TRUSTED_ORIGINS", "").split(",")
    if origin.strip()
]

JWT_ALGORITHM = os.environ.get("JWT_ALGORITHM", "RS256")
JWT_ISSUER = os.environ.get("JWT_ISSUER", "ittifaq")
JWT_AUDIENCE = os.environ.get("JWT_AUDIENCE", "ittifaq-api")
JWT_ACCESS_TTL_SECONDS = int(os.environ.get("JWT_ACCESS_TTL_SECONDS", "900"))
JWT_REFRESH_TTL_SECONDS = int(os.environ.get("JWT_REFRESH_TTL_SECONDS", "1209600"))
JWT_REFRESH_ABSOLUTE_TTL_SECONDS = int(
    os.environ.get("JWT_REFRESH_ABSOLUTE_TTL_SECONDS", "2592000")
)
JWT_REFRESH_GRACE_SECONDS = int(os.environ.get("JWT_REFRESH_GRACE_SECONDS", "15"))
JWT_LEEWAY_SECONDS = int(os.environ.get("JWT_LEEWAY_SECONDS", "30"))
JWT_KEYS_DIR = os.environ.get("JWT_KEYS_DIR", str(BASE_DIR / "keys"))
JWT_ALLOW_EPHEMERAL_KEYS = (
    os.environ.get("JWT_ALLOW_EPHEMERAL_KEYS", "1" if DEBUG else "0") == "1"
)
JWT_CHECK_REVOCATION = os.environ.get("JWT_CHECK_REVOCATION", "1") == "1"

REFRESH_COOKIE_NAME = os.environ.get("REFRESH_COOKIE_NAME", "ittifaq_refresh")
REFRESH_COOKIE_PATH = os.environ.get("REFRESH_COOKIE_PATH", "/api/v1/auth")
REFRESH_COOKIE_SAMESITE = os.environ.get("REFRESH_COOKIE_SAMESITE", "Lax")
REFRESH_COOKIE_SECURE = (
    os.environ.get("REFRESH_COOKIE_SECURE", "0" if DEBUG else "1") == "1"
)

DEFAULT_PHONE_REGION = os.environ.get("DEFAULT_PHONE_REGION", "EG")
TEXTBEE_API_KEY = os.environ.get("TEXTBEE_API_KEY", "")
TEXTBEE_DEVICE_ID = os.environ.get("TEXTBEE_DEVICE_ID", "")
TEXTBEE_BASE_URL = os.environ.get(
    "TEXTBEE_BASE_URL", "https://api.textbee.dev/api/v1"
)
OTP_TTL_SECONDS = int(os.environ.get("OTP_TTL_SECONDS", "300"))
OTP_MAX_ATTEMPTS = int(os.environ.get("OTP_MAX_ATTEMPTS", "5"))
OTP_DEV_REVEAL = DEBUG

RESEND_API_KEY = os.environ.get("RESEND_API_KEY", "")
PASSWORD_RESET_FROM_EMAIL = os.environ.get(
    "PASSWORD_RESET_FROM_EMAIL", "Ittifaq <onboarding@resend.dev>"
)
FRONTEND_BASE_URL = os.environ.get("FRONTEND_BASE_URL", "http://localhost:3000").rstrip("/")
PASSWORD_RESET_TTL_SECONDS = int(os.environ.get("PASSWORD_RESET_TTL_SECONDS", "1800"))
PASSWORD_RESET_MAX_REQUESTS = int(os.environ.get("PASSWORD_RESET_MAX_REQUESTS", "5"))

R2_ACCOUNT_ID = os.environ.get("R2_ACCOUNT_ID") or os.environ.get("Account_ID", "")
R2_ENDPOINT = os.environ.get("R2_ENDPOINT") or os.environ.get("S3_Endpoint", "")
R2_ACCESS_KEY_ID = os.environ.get("R2_ACCESS_KEY_ID") or os.environ.get(
    "Access_Key_ID", ""
)
R2_SECRET_ACCESS_KEY = os.environ.get("R2_SECRET_ACCESS_KEY") or os.environ.get(
    "Secret_Access_Key", ""
)
R2_BUCKET = os.environ.get("R2_BUCKET", "images-storage")
R2_PUBLIC_URL = os.environ.get("R2_PUBLIC_URL", "").rstrip("/")
R2_MAX_UPLOAD_BYTES = int(
    os.environ.get("R2_MAX_UPLOAD_BYTES", str(8 * 1024 * 1024))
)
R2_ALLOWED_CONTENT_TYPES = ("image/jpeg", "image/png", "image/webp")
R2_PRESIGN_TTL_SECONDS = int(os.environ.get("R2_PRESIGN_TTL_SECONDS", "300"))

LANGUAGE_CODE = "en"
TIME_ZONE = "UTC"
LANGUAGES = [
    ("en", "English"),
    ("ar", "Arabic"),
]
LOCALE_PATHS = [BASE_DIR / "locale"]
USE_I18N = True

MODELTRANSLATION_DEFAULT_LANGUAGE = "en"
MODELTRANSLATION_LANGUAGES = ("en", "ar")
MODELTRANSLATION_FALLBACK_LANGUAGES = {"default": ("en",), "ar": ("en",)}
MODELTRANSLATION_PREPOPULATE_LANGUAGE = "en"
USE_TZ = True

STATIC_URL = "static/"
DATA_UPLOAD_MAX_MEMORY_SIZE = int(
    os.environ.get("DATA_UPLOAD_MAX_MEMORY_SIZE", str(25 * 1024 * 1024))
)
DEFAULT_AUTO_FIELD = "django.db.models.BigAutoField"
CORS_ALLOW_ALL_ORIGINS = False
CORS_ALLOWED_ORIGINS = [
    origin.strip()
    for origin in os.environ.get(
        "CORS_ALLOWED_ORIGINS", "http://localhost:3000,http://127.0.0.1:3000"
    ).split(",")
    if origin.strip()
]
CORS_ALLOW_CREDENTIALS = True
