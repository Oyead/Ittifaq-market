from django.urls import include, path
from rest_framework.routers import DefaultRouter

from .views import (
    CategoryViewSet,
    ListingViewSet,
    OrderViewSet,
    PaymentViewSet,
    ReviewViewSet,
    UserViewSet,
)

router = DefaultRouter()
router.register("categories", CategoryViewSet, basename="category")
router.register("listings", ListingViewSet, basename="listing")
router.register("orders", OrderViewSet, basename="order")
router.register("payments", PaymentViewSet, basename="payment")
router.register("reviews", ReviewViewSet, basename="review")
router.register("users", UserViewSet, basename="user")

urlpatterns = [
    path("auth/", include("marketplace.api.auth_urls")),
    *router.urls,
]
