from rest_framework.viewsets import ModelViewSet, ReadOnlyModelViewSet

from marketplace.models import Category, Listing, Order, Payment, User

from .serializers import (
    CategorySerializer,
    ListingSerializer,
    OrderSerializer,
    PaymentSerializer,
    UserPublicSerializer,
)


class CategoryViewSet(ReadOnlyModelViewSet):
    queryset = Category.objects.select_related("parent").order_by("id")
    serializer_class = CategorySerializer


class ListingViewSet(ModelViewSet):
    queryset = Listing.objects.select_related("category", "seller").order_by(
        "listing_id"
    )
    serializer_class = ListingSerializer
    http_method_names = ["get", "post", "put", "patch", "delete", "head", "options"]


class OrderViewSet(ReadOnlyModelViewSet):
    queryset = Order.objects.select_related("listing", "seller", "buyer").order_by(
        "order_id"
    )
    serializer_class = OrderSerializer


class PaymentViewSet(ReadOnlyModelViewSet):
    queryset = Payment.objects.select_related("order").order_by("id")
    serializer_class = PaymentSerializer


class UserViewSet(ReadOnlyModelViewSet):
    queryset = User.objects.order_by("user_id")
    serializer_class = UserPublicSerializer
