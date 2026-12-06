from django.db import transaction
from django.db.models import Avg, Count, Q
from django.utils import timezone
from rest_framework import serializers as drf_serializers
from rest_framework import status
from rest_framework.decorators import action
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.viewsets import ModelViewSet, ReadOnlyModelViewSet

from marketplace.api.permissions import (
    CanCreateListing,
    CanManageCategories,
    CanModerateListing,
    CanRefundPayment,
    CanViewPayment,
    IsListingOwnerOrStaff,
    IsOrderBuyer,
    IsOrderParticipant,
    IsOrderSeller,
    IsReviewSeller,
    IsVerifiedUser,
)
from marketplace.models import (
    AuditEvent,
    Category,
    Listing,
    ListingInquiry,
    Order,
    Payment,
    Review,
    Role,
    SellerProfile,
    User,
)
from marketplace.services.listing_risk_service import evaluate_listing
from marketplace.services.review_service import mark_reply, recompute_seller_rating
from marketplace.services.trust_service import can_publish, maybe_promote_seller

from .serializers import (
    CategorySerializer,
    ListingContactSerializer,
    ListingDetailSerializer,
    ListingModerationSerializer,
    ListingSerializer,
    ListingWriteSerializer,
    OrderCreateSerializer,
    OrderSerializer,
    PaymentSerializer,
    ReviewCreateSerializer,
    ReviewReplySerializer,
    ReviewSerializer,
    UserPublicSerializer,
)

STAFF_ROLES = {Role.MODERATOR, Role.ADMIN, Role.SUPERADMIN, Role.SUPPORT, Role.FINANCE}


class ScopedThrottleMixin:
    read_scope = "public_read"
    write_scope = "listing_write"

    def get_throttles(self):
        self.throttle_scope = (
            self.write_scope if self.request.method not in ("GET", "HEAD", "OPTIONS") else self.read_scope
        )
        return super().get_throttles()


class CategoryViewSet(ScopedThrottleMixin, ModelViewSet):
    queryset = Category.objects.select_related("parent").order_by("id")
    serializer_class = CategorySerializer
    write_scope = "listing_write"

    def get_queryset(self):
        return (
            Category.objects.select_related("parent")
            .annotate(
                listing_count=Count(
                    "listing", filter=Q(listing__status=Listing.Status.ACTIVE)
                )
            )
            .order_by("id")
        )

    def get_permissions(self):
        if self.action in ("list", "retrieve"):
            return [AllowAny()]
        return [CanManageCategories()]


def ensure_seller_profile(user):
    profile, _ = SellerProfile.objects.get_or_create(
        user=user,
        defaults={"status": SellerProfile.Status.ACTIVE, "tier": SellerProfile.Tier.NEW},
    )
    if profile.status == SellerProfile.Status.NONE:
        profile.status = SellerProfile.Status.ACTIVE
        profile.save(update_fields=["status", "updated_at"])
    return profile


class ListingViewSet(ScopedThrottleMixin, ModelViewSet):
    serializer_class = ListingSerializer
    http_method_names = ["get", "post", "put", "patch", "delete", "head", "options"]

    def get_queryset(self):
        queryset = Listing.objects.select_related("category", "seller", "seller__seller_profile")
        user = self.request.user
        if user.is_authenticated and user.has_any_role(
            Role.MODERATOR, Role.ADMIN, Role.SUPERADMIN
        ):
            queryset = queryset.order_by("listing_id")
        elif user.is_authenticated:
            queryset = queryset.filter(
                Q(status=Listing.Status.ACTIVE) | Q(seller=user)
            ).distinct().order_by("listing_id")
        else:
            queryset = queryset.filter(status=Listing.Status.ACTIVE).order_by("listing_id")

        mine = self.request.query_params.get("mine")
        if mine and mine.lower() in ("1", "true", "yes"):
            if not user.is_authenticated:
                return queryset.none()
            return queryset.filter(seller=user).order_by("-listing_id")

        slug = self.request.query_params.get("slug")
        if slug:
            queryset = queryset.filter(slug=slug)
        return queryset

    def get_serializer_class(self):
        if self.action == "contact":
            return ListingContactSerializer
        if self.action == "moderate":
            return ListingModerationSerializer
        if self.action in ("create", "update", "partial_update"):
            return ListingWriteSerializer
        if self.action == "retrieve":
            return ListingDetailSerializer
        if self.action == "list" and self.request.query_params.get("slug"):
            return ListingDetailSerializer
        return ListingSerializer

    def get_permissions(self):
        if self.action in ("list", "retrieve"):
            return [AllowAny()]
        if self.action == "create":
            return [CanCreateListing()]
        if self.action == "contact":
            return [IsVerifiedUser()]
        if self.action == "moderate":
            return [CanModerateListing()]
        return [IsAuthenticated(), IsListingOwnerOrStaff()]

    def perform_create(self, serializer):
        ensure_seller_profile(self.request.user)
        listing = serializer.save(seller=self.request.user)
        evaluate_listing(listing)
        if listing.status == Listing.Status.ACTIVE:
            allowed, reason = can_publish(self.request.user, listing)
            if not allowed:
                listing.status = Listing.Status.DRAFT
                listing.hold_reason = reason
                listing.save(update_fields=["status", "hold_reason", "updated_at"])

    def perform_update(self, serializer):
        ensure_seller_profile(self.request.user)
        listing = serializer.instance
        previous_status = listing.status
        updated = serializer.save()
        evaluate_listing(updated)
        if updated.status == Listing.Status.ACTIVE and previous_status != Listing.Status.ACTIVE:
            allowed, reason = can_publish(self.request.user, updated)
            if not allowed:
                updated.status = Listing.Status.DRAFT
                updated.hold_reason = reason
                updated.save(update_fields=["status", "hold_reason", "updated_at"])

    def destroy(self, request, *args, **kwargs):
        listing = self.get_object()
        listing.status = Listing.Status.REMOVED
        listing.save(update_fields=["status", "updated_at"])
        return Response(status=status.HTTP_204_NO_CONTENT)

    @action(detail=True, methods=["post"])
    def publish(self, request, pk=None):
        listing = self.get_object()
        ensure_seller_profile(request.user)
        allowed, reason = can_publish(request.user, listing)
        if not allowed:
            return Response({"detail": reason}, status=status.HTTP_403_FORBIDDEN)
        listing.status = Listing.Status.ACTIVE
        if listing.moderation_status == Listing.ModerationStatus.AUTO_APPROVED:
            listing.published_at = timezone.now()
        listing.save(update_fields=["status", "published_at", "updated_at"])
        AuditEvent.objects.create(
            actor=request.user,
            action="listing.publish",
            target_type="listing",
            target_id=str(listing.pk),
        )
        return Response(self.get_serializer(listing).data)

    @action(detail=True, methods=["post"])
    def contact(self, request, pk=None):
        listing = self.get_object()
        if listing.seller_id == request.user.pk:
            return Response({"detail": "You cannot contact yourself"}, status=status.HTTP_400_BAD_REQUEST)
        if listing.status != Listing.Status.ACTIVE:
            return Response({"detail": "Listing is not available"}, status=status.HTTP_400_BAD_REQUEST)
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        inquiry = ListingInquiry.objects.create(
            listing=listing,
            sender=request.user,
            recipient=listing.seller,
            message=serializer.validated_data["message"],
        )
        AuditEvent.objects.create(
            actor=request.user,
            action="listing.contact",
            target_type="listing",
            target_id=str(listing.pk),
            metadata={"inquiry_id": inquiry.inquiry_id},
        )
        return Response(
            {"detail": "Message sent to the seller", "inquiry_id": inquiry.inquiry_id},
            status=status.HTTP_201_CREATED,
        )

    @action(detail=True, methods=["post"], permission_classes=[CanModerateListing])
    def moderate(self, request, pk=None):
        listing = self.get_object()
        serializer = self.get_serializer(listing, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save(moderated_by=request.user, moderated_at=timezone.now())
        AuditEvent.objects.create(
            actor=request.user,
            action="listing.moderate",
            target_type="listing",
            target_id=str(listing.pk),
            metadata=serializer.validated_data,
        )
        return Response(ListingSerializer(listing, context={"request": request}).data)


class OrderViewSet(ScopedThrottleMixin, ModelViewSet):
    serializer_class = OrderSerializer
    http_method_names = ["get", "post", "put", "patch", "delete", "head", "options"]
    write_scope = "order_write"

    def get_queryset(self):
        queryset = Order.objects.select_related("listing", "seller", "buyer")
        user = self.request.user
        if not user.is_authenticated:
            return queryset.none()
        if user.has_any_role(*STAFF_ROLES):
            return queryset.order_by("order_id")
        return queryset.filter(
            Q(buyer=user) | Q(seller=user)
        ).distinct().order_by("order_id")

    def get_serializer_class(self):
        if self.action == "create":
            return OrderCreateSerializer
        return OrderSerializer

    def get_permissions(self):
        if self.action == "create":
            return [IsVerifiedUser()]
        if self.action in ("cancel", "complete"):
            return [IsAuthenticated(), IsOrderBuyer()]
        if self.action == "fulfill":
            return [IsAuthenticated(), IsOrderSeller()]
        if self.action == "refund":
            return [CanRefundPayment()]
        return [IsAuthenticated(), IsOrderParticipant()]

    @transaction.atomic
    def perform_create(self, serializer):
        listing = Listing.objects.select_for_update().get(
            pk=serializer.validated_data["listing"].pk
        )
        if listing.status != Listing.Status.ACTIVE:
            raise drf_serializers.ValidationError("Listing is not available")
        if listing.seller_id == self.request.user.pk:
            raise drf_serializers.ValidationError("You cannot buy your own listing")
        serializer.save(
            buyer=self.request.user,
            seller=listing.seller,
            price=listing.price,
            status=Order.Status.PENDING,
        )

    @action(detail=True, methods=["post"])
    def cancel(self, request, pk=None):
        order = self.get_object()
        if order.status not in (Order.Status.PENDING, Order.Status.PAID):
            return Response({"detail": "Order cannot be cancelled"}, status=400)
        order.status = Order.Status.CANCELLED
        order.cancelled_at = timezone.now()
        order.save(update_fields=["status", "cancelled_at", "updated_at"])
        return Response(self.get_serializer(order).data)

    @action(detail=True, methods=["post"])
    def fulfill(self, request, pk=None):
        order = self.get_object()
        if order.status != Order.Status.PAID:
            return Response({"detail": "Only paid orders can be fulfilled"}, status=400)
        order.status = Order.Status.FULFILLED
        order.save(update_fields=["status", "updated_at"])
        maybe_promote_seller(order.seller)
        return Response(self.get_serializer(order).data)

    @action(detail=True, methods=["post"])
    def complete(self, request, pk=None):
        order = self.get_object()
        if order.status != Order.Status.FULFILLED:
            return Response({"detail": "Only fulfilled orders can be completed"}, status=400)
        order.status = Order.Status.COMPLETED
        order.completed_at = timezone.now()
        order.save(update_fields=["status", "completed_at", "updated_at"])
        maybe_promote_seller(order.seller)
        return Response(self.get_serializer(order).data)

    @action(detail=True, methods=["post"], permission_classes=[CanRefundPayment])
    def refund(self, request, pk=None):
        order = self.get_object()
        if order.status not in (Order.Status.PAID, Order.Status.FULFILLED):
            return Response({"detail": "Order is not refundable"}, status=400)
        order.status = Order.Status.REFUNDED
        order.save(update_fields=["status", "updated_at"])
        AuditEvent.objects.create(
            actor=request.user,
            action="order.refund",
            target_type="order",
            target_id=str(order.pk),
        )
        return Response(self.get_serializer(order).data)


class PaymentViewSet(ScopedThrottleMixin, ReadOnlyModelViewSet):
    serializer_class = PaymentSerializer
    throttle_scope = "payment_read"

    def get_queryset(self):
        queryset = Payment.objects.select_related("order")
        user = self.request.user
        if not user.is_authenticated:
            return queryset.none()
        if user.has_any_role(Role.FINANCE, Role.ADMIN, Role.SUPERADMIN, Role.SUPPORT):
            return queryset.order_by("id")
        return queryset.filter(
            Q(order__buyer=user) | Q(order__seller=user)
        ).distinct().order_by("id")

    def get_permissions(self):
        return [IsAuthenticated(), CanViewPayment()]


class ReviewViewSet(ScopedThrottleMixin, ModelViewSet):
    serializer_class = ReviewSerializer
    http_method_names = ["get", "post", "head", "options"]
    read_scope = "public_read"
    write_scope = "review_write"

    def _seller_param(self):
        raw = self.request.query_params.get("seller")
        if not raw:
            return None
        try:
            return int(raw)
        except (TypeError, ValueError):
            return None

    def get_queryset(self):
        queryset = Review.objects.select_related(
            "listing", "seller", "buyer"
        ).order_by("-created_at", "-review_id")

        seller_id = self._seller_param()
        if seller_id is not None:
            return queryset.filter(seller_id=seller_id)

        user = self.request.user
        if not user.is_authenticated:
            return queryset.none()

        direction = self.request.query_params.get("direction")
        if direction == "received":
            return queryset.filter(seller=user)
        if direction == "left":
            return queryset.filter(buyer=user)
        if user.has_any_role(*STAFF_ROLES):
            return queryset
        return queryset.filter(Q(seller=user) | Q(buyer=user)).distinct()

    def get_serializer_class(self):
        if self.action == "create":
            return ReviewCreateSerializer
        if self.action == "reply":
            return ReviewReplySerializer
        return ReviewSerializer

    def get_permissions(self):
        if self.action in ("list", "summary") and self._seller_param() is not None:
            return [AllowAny()]
        if self.action == "reply":
            return [IsAuthenticated(), IsReviewSeller()]
        return [IsAuthenticated()]

    @transaction.atomic
    def perform_create(self, serializer):
        order = Order.objects.select_for_update().get(
            pk=serializer.validated_data["order"].pk
        )
        serializer.validated_data["order"] = order
        review = serializer.save()
        recompute_seller_rating(review.seller_id)
        AuditEvent.objects.create(
            actor=self.request.user,
            action="review.create",
            target_type="review",
            target_id=str(review.pk),
            metadata={"order_id": review.order_id, "seller_id": review.seller_id},
        )

    @action(detail=True, methods=["post"])
    def reply(self, request, pk=None):
        review = self.get_object()
        serializer = self.get_serializer(review, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        mark_reply(review, serializer.validated_data["reply"])
        return Response(ReviewSerializer(review, context={"request": request}).data)

    @action(detail=False, methods=["get"])
    def summary(self, request):
        seller_id = self._seller_param()
        if seller_id is None and request.user.is_authenticated:
            seller_id = request.user.pk
        if seller_id is None:
            return Response({"detail": "Seller is required"}, status=status.HTTP_400_BAD_REQUEST)

        reviews = Review.objects.filter(seller_id=seller_id)
        aggregate = reviews.aggregate(count=Count("review_id"), average=Avg("rating"))
        count = aggregate["count"] or 0
        average = aggregate["average"]
        positive = reviews.filter(rating__gte=4).count() if count else 0
        return Response(
            {
                "seller_id": seller_id,
                "count": count,
                "average": f"{average:.2f}" if average is not None else "0.00",
                "positive_ratio": round((positive / count) * 100) if count else 0,
            }
        )


class UserViewSet(ScopedThrottleMixin, ReadOnlyModelViewSet):
    queryset = User.objects.filter(is_active=True).order_by("user_id")
    serializer_class = UserPublicSerializer

    def get_permissions(self):
        return [IsAuthenticated()]
