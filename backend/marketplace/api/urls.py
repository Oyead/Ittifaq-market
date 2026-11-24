from rest_framework.routers import DefaultRouter

from .views import (
    CategoryViewSet,
    ListingViewSet,
    OrderViewSet,
    PaymentViewSet,
    UserViewSet,
)

router = DefaultRouter()
router.register("categories", CategoryViewSet)
router.register("listings", ListingViewSet)
router.register("orders", OrderViewSet)
router.register("payments", PaymentViewSet)
router.register("users", UserViewSet)

urlpatterns = router.urls
