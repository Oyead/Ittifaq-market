from django.urls import include, path

from ittifaq.views import health, home

urlpatterns = [
    path("", home, name="home"),
    path("health/", health, name="health"),
    path("api/v1/", include("marketplace.api.urls")),
]
