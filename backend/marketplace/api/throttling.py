import hmac

from django.conf import settings


def is_internal_request(request) -> bool:
    expected = getattr(settings, "INTERNAL_API_KEY", "")
    if not expected:
        return False
    header = getattr(settings, "INTERNAL_API_KEY_HEADER", "X-Ittifaq-Internal-Key")
    supplied = request.headers.get(header, "")
    return bool(supplied) and hmac.compare_digest(supplied, expected)
