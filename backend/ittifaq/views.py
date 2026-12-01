from django.http import JsonResponse
from django.views.decorators.cache import cache_control

from marketplace.auth.jwt_keys import get_jwks


def home(request):
    return JsonResponse({"status": "ok", "message": "Django server is running"})


def health(request):
    return JsonResponse({"status": "healthy"})


@cache_control(public=True, max_age=600)
def jwks(request):
    return JsonResponse(get_jwks())
