from django.urls import include, path

from ittifaq.views import health, home, jwks

urlpatterns = [
    path("", home, name="home"),
    path("health/", health, name="health"),
    path(".well-known/jwks.json", jwks, name="jwks"),
    path("api/v1/", include("marketplace.api.urls")),
]
