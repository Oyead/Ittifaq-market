from django.db import transaction
from django.db.models import Avg, Count, F, IntegerField, OuterRef, Q, Subquery, TextField
from django.db.models.functions import Coalesce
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
    Block,
    Category,
    Conversation,
    ConversationRead,
    Listing,
    ListingFavorite,
    ListingInquiry,
    Message,
    Notification,
    Order,
    Payment,
    Report,
    Review,
    Role,
    SellerProfile,
    User,
)
from marketplace.api.throttling import is_internal_request
from marketplace.services.listing_risk_service import evaluate_listing
from marketplace.services.notification_service import (
    notify,
    review_notification,
)
from marketplace.services.chat_service import (
    ChatError,
    ChatPermissionError,
    assert_participant,
    conversation_unread_count,
    create_report,
    get_or_create_conversation,
    mark_all_read,
    mark_conversation_read,
    send_message,
    unread_count_for_user,
)
from marketplace.services.order_service import (
    OrderTransitionError,
    apply_payment_result,
    create_order,
    transition_order,
)
from marketplace.services.review_service import mark_reply, recompute_seller_rating
from marketplace.services.trust_service import can_publish

from .serializers import (
    BlockCreateSerializer,
    CategorySerializer,
    ConversationCreateSerializer,
    ConversationReadSerializer,
    ConversationSerializer,
    InquiryReadSerializer,
    InquiryReplySerializer,
    InquirySerializer,
    ListingContactSerializer,
    ListingDetailSerializer,
    ListingListSerializer,
    ListingModerationSerializer,
    ListingSerializer,
    ListingWriteSerializer,
    MessageCreateSerializer,
    MessageSerializer,
    MockCheckoutCreateSerializer,
    MockWebhookSerializer,
    NotificationSerializer,
    OrderCreateSerializer,
    OrderSerializer,
    PaymentSerializer,
    ReportCreateSerializer,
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

    def finalize_response(self, request, response, *args, **kwargs):
        response = super().finalize_response(request, response, *args, **kwargs)
        if (
            request.method in ("GET", "HEAD")
            and response.status_code == 200
            and not request.user.is_authenticated
            and getattr(self, "action", None) in ("list", "retrieve", "view")
        ):
            response["Cache-Control"] = "public, s-maxage=60"
        return response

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


def _count_for(qs, fk):
    sub = (
        qs.filter(**{fk: OuterRef("pk")})
        .order_by()
        .values(fk)
        .annotate(n=Count("pk"))
        .values("n")
    )
    return Coalesce(Subquery(sub, output_field=IntegerField()), 0)


def _first_active_listing_field(field):
    sub = (
        Listing.objects.filter(seller=OuterRef("pk"), status=Listing.Status.ACTIVE)
        .order_by("listing_id")
        .values(field)[:1]
    )
    return Subquery(sub, output_field=TextField())


class SellerViewSet(ScopedThrottleMixin, ReadOnlyModelViewSet):
    serializer_class = SellerPublicSerializer
    http_method_names = ["get", "head", "options"]

    def get_queryset(self):
        return (
            User.objects.select_related("seller_profile")
            .filter(seller_profile__isnull=False)
            .annotate(
                sales_count=_count_for(
                    Order.objects.filter(status=Order.Status.COMPLETED), "seller"
                ),
                active_listings_count=_count_for(
                    Listing.objects.filter(status=Listing.Status.ACTIVE), "seller"
                ),
                active_listing_glyph=_first_active_listing_field("glyph"),
                active_listing_tone=_first_active_listing_field("tone"),
            )
            .order_by("user_id")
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

        category = self.request.query_params.get("category")
        if category:
            if category.isdigit():
                queryset = queryset.filter(category_id=int(category))
            else:
                matching_ids = [
                    c.pk for c in Category.objects.all() if slugify(c.name) == category
                ]
                queryset = queryset.filter(category_id__in=matching_ids)

        search = self.request.query_params.get("search") or self.request.query_params.get("q")
        if search:
            queryset = queryset.filter(
                Q(title__icontains=search)
                | Q(description__icontains=search)
                | Q(note__icontains=search)
                | Q(category__name__icontains=search)
                | Q(seller__user_name__icontains=search)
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
        if self.action == "list":
            return ListingListSerializer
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
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        try:
            conversation, _ = get_or_create_conversation(listing=listing, buyer=request.user)
            message, created = send_message(
                conversation=conversation,
                sender=request.user,
                body=serializer.validated_data["message"],
            )
        except ChatPermissionError as exc:
            return Response({"detail": str(exc)}, status=status.HTTP_403_FORBIDDEN)
        except ChatError as exc:
            return Response({"detail": str(exc)}, status=status.HTTP_400_BAD_REQUEST)

        if created:
            try:
                from marketplace.realtime import publish_to_user
                publish_to_user(listing.seller_id, {
                    "type": "message.created",
                    "conversation_id": conversation.conversation_id,
                    "message": MessageSerializer(message, context={"request": request}).data,
                })
            except Exception:
                pass
            AuditEvent.objects.create(
                actor=request.user,
                action="listing.contact",
                target_type="listing",
                target_id=str(listing.pk),
                metadata={
                    "conversation_id": conversation.conversation_id,
                    "message_id": message.message_id,
                },
            )
        return Response(
            {
                "detail": "Message sent to the seller",
                "conversation_id": conversation.conversation_id,
                "message_id": message.message_id,
                "inquiry_id": message.message_id,
            },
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


def _conversation_for_user_or_404(user, conversation_id):
    conversation = get_object_or_404(
        Conversation.objects.select_related(
            "listing", "listing__category", "buyer", "buyer__seller_profile",
            "seller", "seller__seller_profile",
        ),
        pk=conversation_id,
    )
    assert_participant(conversation, user)
    return conversation


def _resolve_conversation_from_key(user, key: str):
    key = (key or "").strip()
    if key.isdigit():
        return _conversation_for_user_or_404(user, int(key))
    try:
        listing_id, other_id = (int(part) for part in key.split("-", 1))
    except (TypeError, ValueError):
        raise ChatError("Invalid conversation key.")
    conversation = Conversation.objects.select_related(
        "listing", "listing__category", "buyer", "buyer__seller_profile",
        "seller", "seller__seller_profile",
    ).filter(listing_id=listing_id).filter(
        Q(buyer_id=user.pk, seller_id=other_id) | Q(seller_id=user.pk, buyer_id=other_id)
    ).first()
    if conversation is None:
        raise Http404("Conversation not found.")
    return conversation


def _serialize_thread(conversation: Conversation, user, *, messages=None):
    other = conversation.seller if conversation.buyer_id == user.pk else conversation.buyer
    profile = getattr(other, "seller_profile", None) if other else None
    listing = conversation.listing
    msgs = messages if messages is not None else list(
        conversation.messages.select_related("sender").order_by("created_at", "message_id")
    )
    unread = conversation_unread_count(conversation, user)
    last = msgs[-1] if msgs else None
    blocked_by_me = bool(other and Block.objects.filter(blocker=user, blocked=other).exists())
    blocked_me = bool(other and Block.objects.filter(blocker=other, blocked=user).exists())
    return {
        "key": str(conversation.conversation_id),
        "conversation_id": conversation.conversation_id,
        "legacy_key": f"{listing.listing_id}-{other.pk}" if other else None,
        "is_blocked": blocked_by_me or blocked_me,
        "blocked_by_me": blocked_by_me,
        "blocked_me": blocked_me,
        "listing": {
            "listing_id": listing.listing_id,
            "title": listing.title,
            "slug": listing.slug,
            "price": str(listing.price),
            "picture_url": listing.picture_url,
            "glyph": listing.glyph,
            "tone": listing.tone,
            "location": listing.location,
            "condition_label": listing.condition_label,
        },
        "other_user": {
            "user_id": other.pk if other else None,
            "name": other.user_name if other else "Unknown user",
            "slug": slugify(other.user_name) if other else "user",
            "shop": (profile.business_name if profile and profile.business_name else (other.user_name if other else "Unknown user")),
            "picture_url": other.picture_url if other else None,
            "location": other.location if other else None,
            "is_verified": bool(other and (other.phone_verified_at or other.is_verified)),
            "rating_avg": str(other.rating_avg) if other else "0.00",
            "rating_count": other.rating_count if other else 0,
        },
        "messages": [
            {
                "inquiry_id": m.message_id,
                "message_id": m.message_id,
                "conversation_id": conversation.conversation_id,
                "listing_id": listing.listing_id,
                "listing_title": listing.title,
                "listing_slug": listing.slug,
                "sender": m.sender_id,
                "sender_name": m.sender.user_name if m.sender else None,
                "recipient": conversation.seller_id if m.sender_id == conversation.buyer_id else conversation.buyer_id,
                "recipient_name": (conversation.seller.user_name if m.sender_id == conversation.buyer_id else conversation.buyer.user_name),
                "message": m.body,
                "type": m.type,
                "read_at": None,
                "created_at": m.created_at.isoformat() if m.created_at else None,
            }
            for m in msgs
        ],
        "unread": unread,
        "last_message": last.body if last else "",
        "last_at": last.created_at.isoformat() if last and last.created_at else None,
    }


class ConversationViewSet(ScopedThrottleMixin, ReadOnlyModelViewSet):
    serializer_class = ConversationSerializer
    http_method_names = ["get", "post", "head", "options"]
    write_scope = "message_write"

    def get_permissions(self):
        if self.action in ("create", "messages", "read", "report"):
            return [IsVerifiedUser()]
        return [IsAuthenticated()]

    def get_queryset(self):
        user = self.request.user
        if not user.is_authenticated:
            return Conversation.objects.none()
        qs = (
            Conversation.objects.filter(Q(buyer=user) | Q(seller=user))
            .select_related("listing", "listing__category", "buyer", "buyer__seller_profile", "seller", "seller__seller_profile")
            .order_by("-last_message_at", "-updated_at", "-conversation_id")
        )
        if getattr(self, "action", None) == "list":
            qs = qs.filter(last_message_at__isnull=False)
        return qs

    def retrieve(self, request, *args, **kwargs):
        conversation = _conversation_for_user_or_404(request.user, kwargs.get("pk"))
        return Response(ConversationSerializer(conversation, context={"request": request}).data)

    def create(self, request):
        serializer = ConversationCreateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        listing = get_object_or_404(Listing, pk=serializer.validated_data["listing_id"])
        try:
            conversation, created = get_or_create_conversation(listing=listing, buyer=request.user)
        except ChatPermissionError as exc:
            return Response({"detail": str(exc)}, status=status.HTTP_403_FORBIDDEN)
        except ChatError as exc:
            return Response({"detail": str(exc)}, status=status.HTTP_400_BAD_REQUEST)
        payload = ConversationSerializer(conversation, context={"request": request}).data
        return Response(payload, status=status.HTTP_201_CREATED if created else status.HTTP_200_OK)

    @action(detail=False, methods=["get"], url_path="unread-count")
    def unread_count(self, request):
        return Response({"count": unread_count_for_user(request.user)})

    @action(detail=True, methods=["get", "post"])
    def messages(self, request, pk=None):
        conversation = _conversation_for_user_or_404(request.user, pk)
        if request.method.lower() == "post":
            serializer = MessageCreateSerializer(data=request.data)
            serializer.is_valid(raise_exception=True)
            try:
                message, created = send_message(
                    conversation=conversation,
                    sender=request.user,
                    body=serializer.validated_data["body"],
                    client_msg_id=serializer.validated_data.get("client_msg_id"),
                )
            except ChatPermissionError as exc:
                return Response({"detail": str(exc)}, status=status.HTTP_403_FORBIDDEN)
            except ChatError as exc:
                return Response({"detail": str(exc)}, status=status.HTTP_400_BAD_REQUEST)
            if created:
                try:
                    from marketplace.realtime import publish_to_user
                    publish_to_user(recipient.pk, {
                        "type": "message.created",
                        "conversation_id": conversation.conversation_id,
                        "message": MessageSerializer(message, context={"request": request}).data,
                    })
                except Exception:
                    pass
            return Response(
                MessageSerializer(message, context={"request": request}).data,
                status=status.HTTP_201_CREATED if created else status.HTTP_200_OK,
            )

        qs = conversation.messages.select_related("sender").order_by("created_at", "message_id")
        before_id = request.query_params.get("before_id")
        after_id = request.query_params.get("after_id")
        if before_id:
            qs = qs.filter(message_id__lt=int(before_id))
        if after_id:
            qs = qs.filter(message_id__gt=int(after_id))
        limit = min(max(int(request.query_params.get("limit", 50)), 1), 100)
        # For before_id pagination return latest N before cursor.
        if before_id and not after_id:
            msgs = list(qs.order_by("-created_at", "-message_id")[:limit])
            msgs.reverse()
        else:
            msgs = list(qs[:limit])
        return Response(MessageSerializer(msgs, many=True, context={"request": request}).data)

    @action(detail=True, methods=["post"])
    def read(self, request, pk=None):
        conversation = _conversation_for_user_or_404(request.user, pk)
        serializer = ConversationReadSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        try:
            updated = mark_conversation_read(
                conversation=conversation,
                user=request.user,
                last_read_message_id=serializer.validated_data.get("last_read_message_id"),
            )
        except ChatError as exc:
            return Response({"detail": str(exc)}, status=status.HTTP_400_BAD_REQUEST)
        return Response({"updated": updated})

    @action(detail=False, methods=["post"], url_path="read-all")
    def read_all(self, request):
        return Response({"updated": mark_all_read(user=request.user)})

    @action(detail=True, methods=["post"])
    def report(self, request, pk=None):
        conversation = _conversation_for_user_or_404(request.user, pk)
        serializer = ReportCreateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        message = None
        message_id = serializer.validated_data.get("message_id")
        if message_id:
            message = get_object_or_404(Message, pk=message_id)
        try:
            report = create_report(
                conversation=conversation,
                reporter=request.user,
                message=message,
                reason=serializer.validated_data["reason"],
                details=serializer.validated_data.get("details", ""),
            )
        except ChatError as exc:
            return Response({"detail": str(exc)}, status=status.HTTP_400_BAD_REQUEST)
        return Response({"report_id": report.report_id, "status": report.status}, status=status.HTTP_201_CREATED)


class InquiryViewSet(ScopedThrottleMixin, ReadOnlyModelViewSet):
    """Legacy compat adapter over conversations/messages."""
    serializer_class = InquirySerializer
    http_method_names = ["get", "post", "head", "options"]
    write_scope = "message_write"

    def get_queryset(self):
        # Legacy list endpoint not used by frontend; return empty safe queryset.
        return ListingInquiry.objects.none()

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
        return Response({"count": unread_count_for_user(request.user)})

    @action(detail=False, methods=["post"])
    def reply(self, request):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        inquiry_id = serializer.validated_data["inquiry_id"]
        message = Message.objects.select_related("conversation", "conversation__listing", "conversation__buyer", "conversation__seller").filter(
            Q(message_id=inquiry_id) | Q(metadata__legacy_inquiry_id=inquiry_id)
        ).first()
        if message is None:
            return Response({"detail": "Conversation not found."}, status=status.HTTP_404_NOT_FOUND)
        conversation = message.conversation
        try:
            reply_msg, created = send_message(
                conversation=conversation,
                sender=request.user,
                body=serializer.validated_data["message"],
            )
        except ChatPermissionError as exc:
            return Response({"detail": str(exc)}, status=status.HTTP_403_FORBIDDEN)
        except ChatError as exc:
            return Response({"detail": str(exc)}, status=status.HTTP_400_BAD_REQUEST)
        if created:
            try:
                from marketplace.realtime import publish_to_user
                publish_to_user(recipient.pk, {
                    "type": "message.created",
                    "conversation_id": conversation.conversation_id,
                    "message": MessageSerializer(reply_msg, context={"request": request}).data,
                })
            except Exception:
                pass
        # Return legacy-ish shape
        return Response({
            "inquiry_id": reply_msg.message_id,
            "listing_id": conversation.listing_id,
            "listing_title": conversation.listing.title,
            "listing_slug": conversation.listing.slug,
            "sender": reply_msg.sender_id,
            "sender_name": request.user.user_name,
            "recipient": conversation.seller_id if reply_msg.sender_id == conversation.buyer_id else conversation.buyer_id,
            "recipient_name": None,
            "message": reply_msg.body,
            "read_at": None,
            "created_at": reply_msg.created_at.isoformat(),
        }, status=status.HTTP_201_CREATED)

    @action(detail=False, methods=["post"])
    def read(self, request):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        try:
            conversation = _resolve_conversation_from_key(request.user, serializer.validated_data["thread"])
        except ChatError as exc:
            return Response({"detail": str(exc)}, status=status.HTTP_400_BAD_REQUEST)
        except Http404:
            return Response({"detail": "Conversation not found."}, status=status.HTTP_404_NOT_FOUND)
        updated = mark_conversation_read(conversation=conversation, user=request.user)
        return Response({"updated": updated})

    @action(detail=False, methods=["post"])
    def read_all(self, request):
        return Response({"updated": mark_all_read(user=request.user)})

    @action(detail=False, methods=["get"])
    def threads(self, request):
        user = request.user
        key = request.query_params.get("key")
        qs = Conversation.objects.filter(Q(buyer=user) | Q(seller=user)).select_related(
            "listing", "listing__category", "buyer", "buyer__seller_profile", "seller", "seller__seller_profile"
        )
        if key:
            try:
                conversation = _resolve_conversation_from_key(user, key)
            except (ChatError, Http404):
                return Response([], status=status.HTTP_200_OK)
            qs = qs.filter(pk=conversation.pk)
        else:
            qs = qs.filter(messages__isnull=False).distinct()
        qs = qs.order_by("-last_message_at", "-updated_at", "-conversation_id")
        threads = []
        for conversation in qs:
            msgs = list(conversation.messages.select_related("sender").order_by("created_at", "message_id"))
            threads.append(_serialize_thread(conversation, user, messages=msgs))
        return Response(threads)


class BlockViewSet(ScopedThrottleMixin, ModelViewSet):
    http_method_names = ["get", "post", "delete", "head", "options"]
    write_scope = "message_write"
    serializer_class = UserPublicSerializer

    def get_permissions(self):
        return [IsAuthenticated()]

    def get_queryset(self):
        return Block.objects.filter(blocker=self.request.user).select_related("blocked").order_by("-created_at")

    def list(self, request, *args, **kwargs):
        blocks = self.get_queryset()
        data = [{"user_id": b.blocked_id, "created_at": b.created_at.isoformat()} for b in blocks]
        return Response(data)

    def create(self, request, *args, **kwargs):
        serializer = BlockCreateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        target_id = serializer.validated_data["user_id"]
        if target_id == request.user.pk:
            return Response({"detail": "You cannot block yourself."}, status=status.HTTP_400_BAD_REQUEST)
        target = get_object_or_404(User, pk=target_id)
        Block.objects.get_or_create(blocker=request.user, blocked=target)
        return Response({"user_id": target_id, "blocked": True}, status=status.HTTP_201_CREATED)

    def destroy(self, request, *args, **kwargs):
        # pk is blocked user id
        Block.objects.filter(blocker=request.user, blocked_id=kwargs.get("pk")).delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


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
            .exclude(kind=Notification.Kind.MESSAGE)
            .select_related("actor")
            .order_by("-created_at", "-notification_id")
        )

    def get_permissions(self):
        return [IsAuthenticated()]

    @action(detail=False, methods=["get"], url_path="unread-count")
    def unread_count(self, request):
        count = Notification.objects.filter(
            recipient=request.user, read_at__isnull=True
        ).exclude(kind=Notification.Kind.MESSAGE).count()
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
        ).exclude(kind=Notification.Kind.MESSAGE).update(read_at=timezone.now())
        return Response({"updated": updated})


MOCK_PAYMENT_METHODS = {
    "card": (Payment.Method.CARD, "paymob"),
    "instapay": (Payment.Method.BANK_TRANSFER, "instapay"),
    "wallet": (Payment.Method.WALLET, "mobile_wallet"),
    "fawry": (Payment.Method.CASH, "fawry"),
    "cashondelivery": (Payment.Method.CASH, "cash_on_delivery"),
}


class OrderViewSet(ScopedThrottleMixin, ModelViewSet):
    serializer_class = OrderSerializer
    http_method_names = ["get", "post", "head", "options"]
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

    def perform_create(self, serializer):
        data = serializer.validated_data
        try:
            order = create_order(
                buyer=self.request.user,
                listing_id=data["listing"].pk,
                location=data.get("location") or "",
                fulfillment_method=data.get("fulfillment_method"),
            )
        except OrderTransitionError as exc:
            raise drf_serializers.ValidationError(str(exc)) from exc
        serializer.instance = order

    @action(detail=False, methods=["post"], url_path="mock-checkout")
    def mock_checkout(self, request):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data

        try:
            with transaction.atomic():
                order = create_order(
                    buyer=request.user,
                    listing_id=data["listing"],
                    location=data.get("location") or data.get("address") or "",
                    fulfillment_method=(
                        data.get("fulfillment_method")
                        or Order.FulfillmentMethod.DELIVERY
                    ),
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
                    provider_ref=(
                        f"mock-{order.order_id}-"
                        f"{timezone.now().strftime('%H%M%S')}"
                    ),
                )
        except OrderTransitionError as exc:
            return Response(
                {"detail": str(exc)}, status=status.HTTP_400_BAD_REQUEST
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

        try:
            order, payment = apply_payment_result(
                order_id=data["order_id"],
                payment_id=data["payment_id"],
                result=data["result"],
                provider_ref=data.get("provider_ref"),
            )
        except (Order.DoesNotExist, Payment.DoesNotExist):
            return Response(
                {"detail": "Order or payment not found"},
                status=status.HTTP_404_NOT_FOUND,
            )

        return Response(
            {
                "order": OrderSerializer(order, context={"request": request}).data,
                "payment": PaymentSerializer(payment, context={"request": request}).data,
            }
        )

    @action(detail=True, methods=["post"])
    def cancel(self, request, pk=None):
        order = self.get_object()
        try:
            order = transition_order(
                order,
                Order.Status.CANCELLED,
                actor=request.user,
                reason="buyer cancelled",
            )
        except OrderTransitionError as exc:
            return Response({"detail": str(exc)}, status=400)
        return Response(self.get_serializer(order).data)

    @action(detail=True, methods=["post"])
    def fulfill(self, request, pk=None):
        order = self.get_object()
        try:
            order = transition_order(
                order,
                Order.Status.FULFILLED,
                actor=request.user,
                reason="seller fulfilled",
            )
        except OrderTransitionError as exc:
            return Response({"detail": str(exc)}, status=400)
        return Response(self.get_serializer(order).data)

    @action(detail=True, methods=["post"])
    def complete(self, request, pk=None):
        order = self.get_object()
        try:
            order = transition_order(
                order,
                Order.Status.COMPLETED,
                actor=request.user,
                reason="buyer completed",
            )
        except OrderTransitionError as exc:
            return Response({"detail": str(exc)}, status=400)
        return Response(self.get_serializer(order).data)

    @action(detail=True, methods=["post"], permission_classes=[CanRefundPayment])
    def refund(self, request, pk=None):
        order = self.get_object()
        try:
            order = transition_order(
                order,
                Order.Status.REFUNDED,
                actor=request.user,
                reason="refund issued",
            )
        except OrderTransitionError as exc:
            return Response({"detail": str(exc)}, status=400)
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
