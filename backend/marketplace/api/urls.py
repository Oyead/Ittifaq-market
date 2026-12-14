from django.urls import include, path
from rest_framework.routers import DefaultRouter

from .views import (
    BlockViewSet,
    CategoryViewSet,
    ConversationViewSet,
    InquiryViewSet,
    ListingViewSet,
    NotificationViewSet,
    OrderViewSet,
    PaymentViewSet,
    ReviewViewSet,
    SellerViewSet,
    UserViewSet,
)

router = DefaultRouter()
router.register("categories", CategoryViewSet, basename="category")
router.register("listings", ListingViewSet, basename="listing")
router.register("conversations", ConversationViewSet, basename="conversation")
router.register("inquiries", InquiryViewSet, basename="inquiry")
router.register("blocks", BlockViewSet, basename="block")
router.register("notifications", NotificationViewSet, basename="notification")
router.register("orders", OrderViewSet, basename="order")
router.register("payments", PaymentViewSet, basename="payment")
router.register("reviews", ReviewViewSet, basename="review")
router.register("sellers", SellerViewSet, basename="seller")
router.register("users", UserViewSet, basename="user")

urlpatterns = [
    path("auth/", include("marketplace.api.auth_urls")),
    *router.urls,
]
