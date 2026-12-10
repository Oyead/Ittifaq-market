from django.db import transaction
from django.db.models import Avg, Count, F, OuterRef, Q, Subquery
from django.http import Http404
from django.shortcuts import get_object_or_404
from django.utils import timezone
from django.utils.text import slugify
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
    ListingFavorite,
    ListingInquiry,
    Notification,
    Order,
    Payment,
    Review,
    Role,
    SellerProfile,
    User,
)
from marketplace.api.throttling import is_internal_request
from marketplace.services.listing_risk_service import evaluate_listing
from marketplace.services.notification_service import (
    message_notification,
    notify,
    order_notification,
    review_notification,
)
from marketplace.services.review_service import mark_reply, recompute_seller_rating
from marketplace.services.trust_service import can_publish, maybe_promote_seller

from .serializers import (
    CategorySerializer,
    InquiryReadSerializer,
    InquiryReplySerializer,
    InquirySerializer,
    ListingContactSerializer,
    ListingDetailSerializer,
    ListingModerationSerializer,
    ListingSerializer,
    ListingWriteSerializer,
    MockCheckoutCreateSerializer,
    MockWebhookSerializer,
    NotificationSerializer,
    OrderCreateSerializer,
    OrderSerializer,
    PaymentSerializer,
    ReviewCreateSerializer,
    ReviewReplySerializer,
    ReviewSerializer,
    SellerPublicSerializer,
    UserPublicSerializer,
)

STAFF_ROLES = {Role.MODERATOR, Role.ADMIN, Role.SUPERADMIN, Role.SUPPORT, Role.FINANCE}


class ScopedThrottleMixin:
    read_scope = "public_read"
    write_scope = "listing_write"

    def get_throttles(self):
        is_read = self.request.method in ("GET", "HEAD", "OPTIONS")
        if is_read and is_internal_request(self.request):
            return []
        if getattr(self, "action", None) == "view":
            self.throttle_scope = self.read_scope
        else:
            self.throttle_scope = self.read_scope if is_read else self.write_scope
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


class SellerViewSet(ScopedThrottleMixin, ReadOnlyModelViewSet):
    serializer_class = SellerPublicSerializer
    http_method_names = ["get", "head", "options"]

    def get_queryset(self):
        return User.objects.select_related("seller_profile").filter(
            seller_profile__isnull=False
        )

    def get_object(self):
        lookup = str(self.kwargs.get("pk", ""))
        queryset = self.get_queryset()
        if lookup.isdigit():
            obj = get_object_or_404(queryset, pk=int(lookup))
        else:
            obj = next(
                (user for user in queryset if slugify(user.user_name) == lookup),
                None,
            )
            if obj is None:
                raise Http404
        self.check_object_permissions(self.request, obj)
        return obj

    def get_permissions(self):
        return [AllowAny()]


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
        queryset = Listing.objects.select_related(
            "category", "seller", "seller__seller_profile"
        ).annotate(saved_count=Count("favorites", distinct=True))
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

        favorites = self.request.query_params.get("favorites")
        if favorites and favorites.lower() in ("1", "true", "yes"):
            if not user.is_authenticated:
                return queryset.none()
            user_favorites = ListingFavorite.objects.filter(user=user)
            favorited_at = user_favorites.filter(
                listing=OuterRef("pk")
            ).values("created_at")[:1]
            return (
                queryset.filter(listing_id__in=user_favorites.values("listing_id"))
                .annotate(favorited_at=Subquery(favorited_at))
                .order_by("-favorited_at", "-listing_id")
            )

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
        if self.action in ("list", "retrieve", "view"):
            return [AllowAny()]
        if self.action in ("save", "unsave", "favorites_count"):
            return [IsAuthenticated()]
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
        notify(
            request.user,
            kind=Notification.Kind.LISTING,
            title="Your listing is live",
            body=f"{listing.title} is now visible in the marketplace.",
            href=f"/listing/{listing.slug}",
            actor=None,
            metadata={"listing_id": listing.listing_id},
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
        message_notification(inquiry)
        return Response(
            {"detail": "Message sent to the seller", "inquiry_id": inquiry.inquiry_id},
            status=status.HTTP_201_CREATED,
        )

    @action(detail=True, methods=["post"])
    def view(self, request, pk=None):
        listing = self.get_object()
        Listing.objects.filter(pk=listing.pk).update(views=F("views") + 1)
        listing.refresh_from_db(fields=["views"])
        return Response({"views": listing.views})

    @action(detail=False, methods=["get"], url_path="favorites-count")
    def favorites_count(self, request):
        queryset = self.get_queryset().filter(
            listing_id__in=ListingFavorite.objects.filter(
                user=request.user
            ).values("listing_id")
        )
        return Response({"count": queryset.count()})

    @action(detail=True, methods=["post"])
    def save(self, request, pk=None):
        listing = self.get_object()
        ListingFavorite.objects.get_or_create(listing=listing, user=request.user)
        return Response({"saved": listing.favorites.count(), "is_saved": True})

    @action(detail=True, methods=["post"])
    def unsave(self, request, pk=None):
        listing = self.get_object()
        ListingFavorite.objects.filter(
            listing=listing, user=request.user
        ).delete()
        return Response({"saved": listing.favorites.count(), "is_saved": False})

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


class InquiryViewSet(ScopedThrottleMixin, ReadOnlyModelViewSet):
    serializer_class = InquirySerializer
    http_method_names = ["get", "post", "head", "options"]
    write_scope = "message_write"

    def get_queryset(self):
        user = self.request.user
        if not user.is_authenticated:
            return ListingInquiry.objects.none()
        queryset = ListingInquiry.objects.select_related(
            "listing",
            "listing__seller",
            "sender",
            "sender__seller_profile",
            "recipient",
            "recipient__seller_profile",
        )
        direction = self.request.query_params.get("direction")
        if direction == "received":
            queryset = queryset.filter(recipient=user)
        elif direction == "sent":
            queryset = queryset.filter(sender=user)
        else:
            queryset = queryset.filter(Q(sender=user) | Q(recipient=user))
        listing_id = self.request.query_params.get("listing")
        if listing_id:
            queryset = queryset.filter(listing_id=listing_id)
        return queryset.order_by("created_at", "inquiry_id")

    def get_permissions(self):
        return [IsAuthenticated()]

    def get_serializer_class(self):
        if self.action == "reply":
            return InquiryReplySerializer
        if self.action == "read":
            return InquiryReadSerializer
        return InquirySerializer

    @action(detail=False, methods=["get"], url_path="unread-count")
    def unread_count(self, request):
        count = ListingInquiry.objects.filter(
            recipient=request.user, read_at__isnull=True
        ).count()
        return Response({"count": count})

    @action(detail=False, methods=["post"])
    def reply(self, request):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        inquiry = get_object_or_404(
            ListingInquiry.objects.select_related("listing", "sender", "recipient"),
            pk=serializer.validated_data["inquiry_id"],
        )
        user = request.user
        if user.pk not in (inquiry.sender_id, inquiry.recipient_id):
            return Response(
                {"detail": "You are not part of this conversation"},
                status=status.HTTP_403_FORBIDDEN,
            )
        recipient = (
            inquiry.recipient if inquiry.sender_id == user.pk else inquiry.sender
        )
        if recipient is None:
            return Response(
                {"detail": "This conversation is no longer available"},
                status=status.HTTP_400_BAD_REQUEST,
            )
        reply = ListingInquiry.objects.create(
            listing=inquiry.listing,
            sender=user,
            recipient=recipient,
            message=serializer.validated_data["message"],
        )
        message_notification(reply)
        return Response(
            InquirySerializer(reply, context={"request": request}).data,
            status=status.HTTP_201_CREATED,
        )

    @action(detail=False, methods=["post"])
    def read(self, request):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        try:
            listing_id, other_id = (
                int(part) for part in serializer.validated_data["thread"].split("-", 1)
            )
        except (TypeError, ValueError):
            return Response(
                {"detail": "Invalid conversation key"},
                status=status.HTTP_400_BAD_REQUEST,
            )
        updated = ListingInquiry.objects.filter(
            recipient=request.user,
            listing_id=listing_id,
            sender_id=other_id,
            read_at__isnull=True,
        ).update(read_at=timezone.now())
        return Response({"updated": updated})

    @action(detail=False, methods=["post"])
    def read_all(self, request):
        updated = ListingInquiry.objects.filter(
            recipient=request.user, read_at__isnull=True
        ).update(read_at=timezone.now())
        return Response({"updated": updated})

    @action(detail=False, methods=["get"])
    def threads(self, request):
        user = request.user
        queryset = ListingInquiry.objects.select_related(
            "listing",
            "sender",
            "sender__seller_profile",
            "recipient",
            "recipient__seller_profile",
        ).filter(Q(sender=user) | Q(recipient=user))

        key = request.query_params.get("key")
        if key:
            try:
                listing_id, other_id = (int(part) for part in key.split("-", 1))
            except (TypeError, ValueError):
                return Response(
                    {"detail": "Invalid conversation key"},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            queryset = queryset.filter(listing_id=listing_id).filter(
                Q(sender_id=other_id) | Q(recipient_id=other_id)
            )

        threads = {}
        for inquiry in queryset.order_by("created_at", "inquiry_id"):
            other = (
                inquiry.recipient
                if inquiry.sender_id == user.pk
                else inquiry.sender
            )
            if other is None:
                continue
            thread_key = f"{inquiry.listing_id}-{other.pk}"
            thread = threads.get(thread_key)
            if thread is None:
                profile = getattr(other, "seller_profile", None)
                thread = {
                    "key": thread_key,
                    "listing": {
                        "listing_id": inquiry.listing_id,
                        "title": inquiry.listing.title,
                        "slug": inquiry.listing.slug,
                        "price": str(inquiry.listing.price),
                        "picture_url": inquiry.listing.picture_url,
                        "glyph": inquiry.listing.glyph,
                        "tone": inquiry.listing.tone,
                        "location": inquiry.listing.location,
                        "condition_label": inquiry.listing.condition_label,
                    },
                    "other_user": {
                        "user_id": other.pk,
                        "name": other.user_name,
                        "slug": slugify(other.user_name),
                        "shop": profile.business_name if profile and profile.business_name else other.user_name,
                        "picture_url": other.picture_url,
                        "location": other.location,
                        "is_verified": bool(other.phone_verified_at or other.is_verified),
                        "rating_avg": str(other.rating_avg),
                        "rating_count": other.rating_count,
                    },
                    "messages": [],
                    "unread": 0,
                    "last_message": "",
                    "last_at": None,
                }
                threads[thread_key] = thread
            thread["messages"].append(
                InquirySerializer(inquiry, context={"request": request}).data
            )
            if inquiry.recipient_id == user.pk and inquiry.read_at is None:
                thread["unread"] += 1
            thread["last_message"] = inquiry.message
            thread["last_at"] = inquiry.created_at.isoformat()

        ordered = sorted(
            threads.values(),
            key=lambda item: item["last_at"] or "",
            reverse=True,
        )
        return Response(ordered)


class NotificationViewSet(ScopedThrottleMixin, ReadOnlyModelViewSet):
    serializer_class = NotificationSerializer
    http_method_names = ["get", "post", "head", "options"]
    write_scope = "message_write"

    def get_queryset(self):
        user = self.request.user
        if not user.is_authenticated:
            return Notification.objects.none()
        return (
            Notification.objects.filter(recipient=user)
            .select_related("actor")
            .order_by("-created_at", "-notification_id")
        )

    def get_permissions(self):
        return [IsAuthenticated()]

    @action(detail=False, methods=["get"], url_path="unread-count")
    def unread_count(self, request):
        count = Notification.objects.filter(
            recipient=request.user, read_at__isnull=True
        ).count()
        return Response({"count": count})

    @action(detail=True, methods=["post"])
    def read(self, request, pk=None):
        notification = self.get_object()
        if notification.read_at is None:
            notification.read_at = timezone.now()
            notification.save(update_fields=["read_at"])
        return Response(self.get_serializer(notification).data)

    @action(detail=False, methods=["post"])
    def read_all(self, request):
        updated = Notification.objects.filter(
            recipient=request.user, read_at__isnull=True
        ).update(read_at=timezone.now())
        return Response({"updated": updated})


MOCK_PAYMENT_METHODS = {
    "card": (Payment.Method.CARD, "paymob"),
    "instapay": (Payment.Method.BANK_TRANSFER, "instapay"),
    "wallet": (Payment.Method.WALLET, "mobile_wallet"),
    "fawry": (Payment.Method.CASH, "fawry"),
}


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
        if self.action == "mock_checkout":
            return MockCheckoutCreateSerializer
        if self.action == "mock_webhook":
            return MockWebhookSerializer
        return OrderSerializer

    def get_permissions(self):
        if self.action in ("create", "mock_checkout"):
            return [IsVerifiedUser()]
        if self.action == "mock_webhook":
            # Local mock provider callback. In production this would be a signed provider webhook.
            return [AllowAny()]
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
        order = serializer.save(
            buyer=self.request.user,
            seller=listing.seller,
            price=listing.price,
            status=Order.Status.PENDING,
        )
        order_notification(
            order,
            title="New order",
            body=f"{self.request.user.user_name} ordered {listing.title}.",
            recipient=order.seller,
        )

    @action(detail=False, methods=["post"], url_path="mock-checkout")
    def mock_checkout(self, request):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data

        with transaction.atomic():
            listing = Listing.objects.select_for_update().get(pk=data["listing"])
            if listing.status != Listing.Status.ACTIVE:
                return Response({"detail": "Listing is not available"}, status=status.HTTP_400_BAD_REQUEST)
            if listing.seller_id == request.user.pk:
                return Response({"detail": "You cannot buy your own listing"}, status=status.HTTP_400_BAD_REQUEST)

            order = Order.objects.create(
                listing=listing,
                price=listing.price,
                seller=listing.seller,
                buyer=request.user,
                status=Order.Status.PENDING,
                location=data.get("location") or data.get("address") or "",
                fulfillment_method=data.get("fulfillment_method") or Order.FulfillmentMethod.DELIVERY,
            )

            method, provider = MOCK_PAYMENT_METHODS[data["payment_method"]]
            payment = Payment.objects.create(
                order=order,
                type=Payment.Type.PAYMENT,
                method=method,
                price=order.price,
                status=Payment.Status.PENDING,
                provider=provider,
                currency="EGP",
                provider_ref=f"mock-{order.order_id}-{timezone.now().strftime('%H%M%S')}",
            )

        order_notification(
            order,
            title="New order",
            body=f"{request.user.user_name} ordered {listing.title}.",
            recipient=order.seller,
        )
        return Response(
            {
                "order": OrderSerializer(order, context={"request": request}).data,
                "payment": PaymentSerializer(payment, context={"request": request}).data,
                "mock_checkout_url": f"/mock-checkout/{order.order_id}?payment={payment.id}",
            },
            status=status.HTTP_201_CREATED,
        )

    @action(detail=False, methods=["post"], url_path="mock-webhook")
    def mock_webhook(self, request):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data

        with transaction.atomic():
            order = Order.objects.select_for_update().select_related("listing", "seller", "buyer").get(
                pk=data["order_id"]
            )
            payment = Payment.objects.select_for_update().get(
                pk=data["payment_id"], order=order
            )

            if data["result"] == "success":
                payment.status = Payment.Status.CAPTURED
                payment.provider_ref = data.get("provider_ref") or payment.provider_ref or f"mock-paid-{order.order_id}"
                payment.save(update_fields=["status", "provider_ref", "updated_at"])

                if order.status == Order.Status.PENDING:
                    order.status = Order.Status.PAID
                    order.save(update_fields=["status", "updated_at"])
                    order_notification(
                        order,
                        title="Payment confirmed",
                        body=f"Payment for {order.listing.title} was confirmed.",
                        recipient=order.buyer,
                    )
                    order_notification(
                        order,
                        title="Order paid",
                        body=f"{order.listing.title} was paid and is ready to fulfill.",
                        recipient=order.seller,
                    )
            else:
                payment.status = Payment.Status.FAILED
                payment.provider_ref = data.get("provider_ref") or payment.provider_ref or f"mock-failed-{order.order_id}"
                payment.save(update_fields=["status", "provider_ref", "updated_at"])

        return Response(
            {
                "order": OrderSerializer(order, context={"request": request}).data,
                "payment": PaymentSerializer(payment, context={"request": request}).data,
            }
        )

    @action(detail=True, methods=["post"])
    def cancel(self, request, pk=None):
        order = self.get_object()
        if order.status not in (Order.Status.PENDING, Order.Status.PAID):
            return Response({"detail": "Order cannot be cancelled"}, status=400)
        order.status = Order.Status.CANCELLED
        order.cancelled_at = timezone.now()
        order.save(update_fields=["status", "cancelled_at", "updated_at"])
        order_notification(
            order,
            title="Order cancelled",
            body=f"{order.listing.title} was cancelled by the buyer.",
            recipient=order.seller,
        )
        return Response(self.get_serializer(order).data)

    @action(detail=True, methods=["post"])
    def fulfill(self, request, pk=None):
        order = self.get_object()
        if order.status != Order.Status.PAID:
            return Response({"detail": "Only paid orders can be fulfilled"}, status=400)
        order.status = Order.Status.FULFILLED
        order.save(update_fields=["status", "updated_at"])
        maybe_promote_seller(order.seller)
        order_notification(
            order,
            title="Your order is on the way",
            body=f"{order.listing.title} has been fulfilled by the seller.",
            recipient=order.buyer,
        )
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
        order_notification(
            order,
            title="Order completed",
            body=f"{order.listing.title} was completed by the buyer.",
            recipient=order.seller,
        )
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
        for recipient in (order.buyer, order.seller):
            order_notification(
                order,
                title="Order refunded",
                body=f"{order.listing.title} was refunded.",
                recipient=recipient,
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

    def _listing_param(self):
        raw = self.request.query_params.get("listing")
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

        listing_id = self._listing_param()
        if listing_id is not None:
            return queryset.filter(listing_id=listing_id)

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
        if self.action in ("list", "summary") and (
            self._seller_param() is not None or self._listing_param() is not None
        ):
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
        review_notification(
            review,
            recipient=review.seller,
            actor=review.buyer,
            title="New review",
            body=f"{review.buyer.user_name} left a {review.rating}-star review for {review.listing.title}.",
        )

    @action(detail=True, methods=["post"])
    def reply(self, request, pk=None):
        review = self.get_object()
        serializer = self.get_serializer(review, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        mark_reply(review, serializer.validated_data["reply"])
        review_notification(
            review,
            recipient=review.buyer,
            actor=request.user,
            title="Seller replied to your review",
            body=serializer.validated_data["reply"],
        )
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
