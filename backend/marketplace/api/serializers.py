from django.utils.text import slugify
from rest_framework import serializers

from marketplace.models import (
    Block,
    Category,
    Conversation,
    ConversationRead,
    Listing,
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
from marketplace.services.image_service import (
    ImageValidationError,
    normalize_image_urls,
    sync_listing_images,
)


class UserPublicSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = [
            "user_id",
            "user_name",
            "picture_url",
            "location",
            "is_verified",
            "rating_avg",
            "rating_count",
            "created_at",
        ]
        read_only_fields = fields


class UserSelfSerializer(serializers.ModelSerializer):
    roles = serializers.SerializerMethodField()
    seller_tier = serializers.CharField(source="seller_profile.tier", read_only=True)

    class Meta:
        model = User
        fields = [
            "user_id",
            "phone",
            "user_email",
            "user_name",
            "user_dob",
            "picture_url",
            "location",
            "is_verified",
            "phone_verified_at",
            "email_verified_at",
            "rating_avg",
            "rating_count",
            "created_at",
            "roles",
            "seller_tier",
        ]
        read_only_fields = [
            "user_id",
            "phone",
            "is_verified",
            "phone_verified_at",
            "email_verified_at",
            "rating_avg",
            "rating_count",
            "created_at",
            "roles",
            "seller_tier",
        ]

    def get_roles(self, obj):
        return sorted(obj.roles)


class CategorySerializer(serializers.ModelSerializer):
    listing_count = serializers.SerializerMethodField()

    class Meta:
        model = Category
        fields = ["id", "name", "parent", "risk_level", "requires_preapproval", "listing_count"]
        read_only_fields = ["listing_count"]

    def get_listing_count(self, obj):
        annotated = getattr(obj, "listing_count", None)
        if annotated is not None:
            return annotated
        return obj.listing.filter(status=Listing.Status.ACTIVE).count()


class SellerPublicSerializer(serializers.ModelSerializer):
    slug = serializers.SerializerMethodField()
    name = serializers.CharField(source="user_name", read_only=True)
    shop = serializers.SerializerMethodField()
    location = serializers.CharField(read_only=True)
    joined = serializers.SerializerMethodField()
    joined_at = serializers.DateTimeField(source="created_at", read_only=True)
    rating = serializers.SerializerMethodField()
    review_count = serializers.IntegerField(source="rating_count", read_only=True)
    sales = serializers.SerializerMethodField()
    active_listings = serializers.SerializerMethodField()
    bio = serializers.SerializerMethodField()
    glyph = serializers.SerializerMethodField()
    tone = serializers.SerializerMethodField()
    verified = serializers.SerializerMethodField()
    badges = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = [
            "user_id",
            "slug",
            "name",
            "shop",
            "location",
            "joined",
            "joined_at",
            "rating",
            "review_count",
            "sales",
            "active_listings",
            "bio",
            "glyph",
            "tone",
            "verified",
            "badges",
        ]
        read_only_fields = fields

    def _profile(self, obj):
        return getattr(obj, "seller_profile", None)

    def _active_listings(self, obj):
        listing = obj.listings.filter(status=Listing.Status.ACTIVE)
        return listing

    def get_slug(self, obj):
        return slugify(obj.user_name)

    def get_shop(self, obj):
        profile = self._profile(obj)
        if profile and profile.business_name:
            return profile.business_name
        return obj.user_name

    def get_joined(self, obj):
        return obj.created_at.strftime("%B %Y")

    def get_rating(self, obj):
        return f"{float(obj.rating_avg or 0):.1f}"

    _MISSING = object()

    def get_sales(self, obj):
        annotated = getattr(obj, "sales_count", self._MISSING)
        if annotated is not self._MISSING:
            return annotated
        return obj.sales.filter(status=Order.Status.COMPLETED).count()

    def get_active_listings(self, obj):
        annotated = getattr(obj, "active_listings_count", self._MISSING)
        if annotated is not self._MISSING:
            return annotated
        return self._active_listings(obj).count()

    def get_bio(self, obj):
        profile = self._profile(obj)
        if profile and profile.business_name:
            return (
                f"{profile.business_name} — selling on Ittifaq "
                f"since {obj.created_at:%B %Y}."
            )
        return f"Selling on Ittifaq since {obj.created_at:%B %Y}."

    def get_glyph(self, obj):
        annotated = getattr(obj, "active_listing_glyph", self._MISSING)
        if annotated is not self._MISSING:
            return annotated or "home"
        listing = self._active_listings(obj).only("glyph").first()
        return listing.glyph if listing and listing.glyph else "home"

    def get_tone(self, obj):
        annotated = getattr(obj, "active_listing_tone", self._MISSING)
        if annotated is not self._MISSING:
            return annotated or "clay"
        listing = self._active_listings(obj).only("tone").first()
        return listing.tone if listing and listing.tone else "clay"

    def get_verified(self, obj):
        return bool(obj.phone_verified_at or obj.is_verified)

    def get_badges(self, obj):
        badges = []
        if obj.phone_verified_at or obj.is_verified:
            badges.append("Phone verified")
        profile = self._profile(obj)
        if profile:
            if profile.id_verified:
                badges.append("ID verified")
            if profile.payout_verified:
                badges.append("Payout verified")
            if profile.seller_type in (
                SellerProfile.SellerType.BUSINESS,
                SellerProfile.SellerType.DEALER,
            ):
                badges.append("Business seller")
        return badges


class ListingSerializer(serializers.ModelSerializer):
    seller = UserPublicSerializer(read_only=True)
    category_name = serializers.CharField(source="category.name", read_only=True)
    category_slug = serializers.SerializerMethodField()
    seller_slug = serializers.SerializerMethodField()
    saved = serializers.SerializerMethodField()

    class Meta:
        model = Listing
        fields = [
            "listing_id",
            "title",
            "slug",
            "price",
            "category",
            "category_name",
            "category_slug",
            "seller",
            "seller_slug",
            "description",
            "note",
            "picture_url",
            "images",
            "glyph",
            "tone",
            "badge",
            "condition_label",
            "views",
            "saved",
            "negotiable",
            "delivery",
            "specs",
            "includes",
            "status",
            "condition",
            "location",
            "created_at",
            "updated_at",
            "expires_at",
            "moderation_status",
            "risk_score",
            "published_at",
        ]
        read_only_fields = [
            "listing_id",
            "seller",
            "created_at",
            "updated_at",
            "moderation_status",
            "risk_score",
            "published_at",
        ]
        extra_kwargs = {"price": {"min_value": 0}}

    def get_category_slug(self, obj):
        return slugify(obj.category.name)

    def get_seller_slug(self, obj):
        return slugify(obj.seller.user_name)

    def get_saved(self, obj):
        annotated = getattr(obj, "saved_count", None)
        if annotated is not None:
            return annotated
        return obj.favorites.count()


class ListingListSerializer(ListingSerializer):
    class Meta(ListingSerializer.Meta):
        fields = [
            "listing_id",
            "title",
            "slug",
            "price",
            "category",
            "category_name",
            "category_slug",
            "seller",
            "description",
            "note",
            "picture_url",
            "images",
            "glyph",
            "tone",
            "badge",
            "condition_label",
            "views",
            "saved",
            "negotiable",
            "delivery",
            "specs",
            "includes",
            "location",
            "created_at",
        ]


class ListingDetailSerializer(ListingSerializer):
    is_saved = serializers.SerializerMethodField()

    class Meta(ListingSerializer.Meta):
        fields = [*ListingSerializer.Meta.fields, "images", "is_saved"]

    def get_is_saved(self, obj):
        request = self.context.get("request")
        user = getattr(request, "user", None)
        if not user or not user.is_authenticated:
            return False
        return obj.favorites.filter(user=user).exists()


class ListingWriteSerializer(serializers.ModelSerializer):
    MAX_IMAGES = 4

    class Meta:
        model = Listing
        fields = [
            "title",
            "slug",
            "price",
            "category",
            "description",
            "note",
            "picture_url",
            "images",
            "glyph",
            "tone",
            "badge",
            "condition_label",
            "negotiable",
            "delivery",
            "specs",
            "includes",
            "status",
            "condition",
            "location",
            "expires_at",
        ]
        extra_kwargs = {"price": {"min_value": 0}}

    def validate_status(self, value):
        if value not in (Listing.Status.DRAFT, Listing.Status.ACTIVE, Listing.Status.SOLD):
            raise serializers.ValidationError("Invalid listing status")
        return value

    def validate_images(self, value):
        if not isinstance(value, list):
            raise serializers.ValidationError("Images must be a list.")
        if len(value) > self.MAX_IMAGES:
            raise serializers.ValidationError(
                f"You can add up to {self.MAX_IMAGES} photos."
            )
        try:
            return normalize_image_urls(value)
        except ImageValidationError as exc:
            raise serializers.ValidationError(str(exc)) from exc

    def create(self, validated_data):
        urls = validated_data.pop("images", [])
        listing = super().create(validated_data)
        sync_listing_images(listing, urls)
        return listing

    def update(self, instance, validated_data):
        urls = validated_data.pop("images", None)
        listing = super().update(instance, validated_data)
        if urls is not None:
            sync_listing_images(listing, urls)
        return listing


class ListingContactSerializer(serializers.Serializer):
    message = serializers.CharField(max_length=2000, trim_whitespace=True)


class ListingModerationSerializer(serializers.ModelSerializer):
    class Meta:
        model = Listing
        fields = ["moderation_status", "hold_reason", "status"]


class OrderSerializer(serializers.ModelSerializer):
    class Meta:
        model = Order
        fields = [
            "order_id",
            "listing",
            "price",
            "seller",
            "buyer",
            "status",
            "location",
            "created_at",
            "updated_at",
            "completed_at",
            "cancelled_at",
            "fulfillment_method",
        ]
        read_only_fields = fields


class OrderCreateSerializer(serializers.ModelSerializer):
    class Meta:
        model = Order
        fields = ["listing", "location", "fulfillment_method"]


class MockCheckoutCreateSerializer(serializers.Serializer):
    listing = serializers.IntegerField()
    fulfillment_method = serializers.ChoiceField(
        choices=Order.FulfillmentMethod.choices, required=False, allow_null=True
    )
    location = serializers.CharField(required=False, allow_blank=True, allow_null=True)
    payment_method = serializers.ChoiceField(
        choices=["card", "instapay", "wallet", "fawry", "cashondelivery"]
    )
    name = serializers.CharField(max_length=200, required=False, allow_blank=True)
    phone = serializers.CharField(max_length=32, required=False, allow_blank=True)
    address = serializers.CharField(max_length=500, required=False, allow_blank=True)
    city = serializers.CharField(max_length=100, required=False, allow_blank=True)
    note = serializers.CharField(max_length=500, required=False, allow_blank=True)


class MockWebhookSerializer(serializers.Serializer):
    order_id = serializers.IntegerField()
    payment_id = serializers.IntegerField()
    result = serializers.ChoiceField(choices=["success", "failure"])
    provider_ref = serializers.CharField(max_length=128, required=False, allow_blank=True)


class ReviewSerializer(serializers.ModelSerializer):
    order_id = serializers.IntegerField(read_only=True)
    listing_id = serializers.IntegerField(source="listing.listing_id", read_only=True)
    listing_slug = serializers.CharField(source="listing.slug", read_only=True)
    listing_title = serializers.CharField(source="listing.title", read_only=True)
    seller_id = serializers.IntegerField(source="seller.user_id", read_only=True)
    seller_name = serializers.CharField(source="seller.user_name", read_only=True)
    buyer_id = serializers.IntegerField(source="buyer.user_id", read_only=True)
    buyer_name = serializers.CharField(source="buyer.user_name", read_only=True)

    class Meta:
        model = Review
        fields = [
            "review_id",
            "order_id",
            "listing_id",
            "listing_slug",
            "listing_title",
            "seller_id",
            "seller_name",
            "buyer_id",
            "buyer_name",
            "rating",
            "body",
            "reply",
            "reply_at",
            "created_at",
        ]
        read_only_fields = fields


class ReviewCreateSerializer(serializers.ModelSerializer):
    class Meta:
        model = Review
        fields = ["order", "rating", "body"]
        extra_kwargs = {
            "body": {"trim_whitespace": True, "min_length": 4, "max_length": 2000},
            "rating": {"min_value": 1, "max_value": 5},
        }

    def validate_order(self, order):
        user = self.context["request"].user
        if order.buyer_id != user.pk:
            raise serializers.ValidationError("You can only review orders you bought.")
        if order.status != Order.Status.COMPLETED:
            raise serializers.ValidationError("Only completed orders can be reviewed.")
        if Review.objects.filter(order=order).exists():
            raise serializers.ValidationError("This order has already been reviewed.")
        return order

    def create(self, validated_data):
        order = validated_data["order"]
        return Review.objects.create(
            order=order,
            listing=order.listing,
            seller=order.seller,
            buyer=self.context["request"].user,
            rating=validated_data["rating"],
            body=validated_data["body"],
        )


class ReviewReplySerializer(serializers.ModelSerializer):
    class Meta:
        model = Review
        fields = ["reply"]
        extra_kwargs = {
            "reply": {"trim_whitespace": True, "min_length": 1, "max_length": 2000},
        }


class PaymentSerializer(serializers.ModelSerializer):
    class Meta:
        model = Payment
        fields = [
            "id",
            "order",
            "type",
            "method",
            "price",
            "status",
            "provider",
            "provider_ref",
            "currency",
            "created_at",
        ]
        read_only_fields = fields

    def to_representation(self, instance):
        data = super().to_representation(instance)
        user = self.context["request"].user
        if not (user.is_authenticated and user.has_any_role(Role.FINANCE, Role.ADMIN, Role.SUPERADMIN)):
            ref = data.get("provider_ref")
            if ref:
                data["provider_ref"] = f"***{ref[-4:]}"
        return data


class NotificationSerializer(serializers.ModelSerializer):
    actor_name = serializers.CharField(source="actor.user_name", read_only=True, default=None)

    class Meta:
        model = Notification
        fields = [
            "notification_id",
            "kind",
            "title",
            "body",
            "href",
            "metadata",
            "read_at",
            "created_at",
            "actor",
            "actor_name",
        ]
        read_only_fields = fields


class InquirySerializer(serializers.ModelSerializer):
    listing_id = serializers.IntegerField(source="listing.listing_id", read_only=True)
    listing_title = serializers.CharField(source="listing.title", read_only=True)
    listing_slug = serializers.CharField(source="listing.slug", read_only=True)
    sender_name = serializers.CharField(source="sender.user_name", read_only=True, default=None)
    recipient_name = serializers.CharField(source="recipient.user_name", read_only=True, default=None)

    class Meta:
        model = ListingInquiry
        fields = [
            "inquiry_id",
            "listing_id",
            "listing_title",
            "listing_slug",
            "sender",
            "sender_name",
            "recipient",
            "recipient_name",
            "message",
            "read_at",
            "created_at",
        ]
        read_only_fields = fields


class InquiryReplySerializer(serializers.Serializer):
    inquiry_id = serializers.IntegerField()
    message = serializers.CharField(max_length=2000, trim_whitespace=True)


class InquiryReadSerializer(serializers.Serializer):
    thread = serializers.CharField(max_length=64)

class ConversationListingSerializer(serializers.ModelSerializer):
    listing_id = serializers.IntegerField(read_only=True)
    category_slug = serializers.SerializerMethodField()
    condition_label = serializers.CharField(read_only=True)

    class Meta:
        model = Listing
        fields = [
            "listing_id", "title", "slug", "price", "picture_url", "glyph", "tone",
            "location", "condition_label", "category_slug",
        ]

    def get_category_slug(self, obj):
        return slugify(obj.category.name) if obj.category_id else ""


class ConversationUserSerializer(serializers.ModelSerializer):
    slug = serializers.SerializerMethodField()
    shop = serializers.SerializerMethodField()
    is_verified = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = [
            "user_id", "user_name", "slug", "shop", "picture_url", "location",
            "is_verified", "rating_avg", "rating_count",
        ]

    def get_slug(self, obj):
        return slugify(obj.user_name)

    def get_shop(self, obj):
        profile = getattr(obj, "seller_profile", None)
        if profile and profile.business_name:
            return profile.business_name
        return obj.user_name

    def get_is_verified(self, obj):
        return bool(obj.phone_verified_at or obj.is_verified)


class MessageSerializer(serializers.ModelSerializer):
    sender_name = serializers.CharField(source="sender.user_name", read_only=True, default=None)

    class Meta:
        model = Message
        fields = [
            "message_id", "conversation_id", "sender", "sender_name", "type",
            "body", "image_url", "metadata", "client_msg_id", "created_at",
        ]
        read_only_fields = fields


class ConversationSerializer(serializers.ModelSerializer):
    listing = ConversationListingSerializer(read_only=True)
    other_user = serializers.SerializerMethodField()
    last_message = serializers.SerializerMethodField()
    unread = serializers.SerializerMethodField()

    class Meta:
        model = Conversation
        fields = [
            "conversation_id", "listing", "buyer_id", "seller_id", "other_user",
            "last_message", "last_message_at", "unread", "created_at", "updated_at",
        ]
        read_only_fields = fields

    def _other(self, obj):
        request = self.context.get("request")
        uid = request.user.pk if request and request.user.is_authenticated else None
        return obj.seller if obj.buyer_id == uid else obj.buyer

    def get_other_user(self, obj):
        other = self._other(obj)
        if other is None:
            return None
        return ConversationUserSerializer(other, context=self.context).data

    def get_last_message(self, obj):
        msg = getattr(obj, "last_message_obj", None)
        if msg is None:
            msgs = getattr(obj, "_prefetched_objects_cache", {}).get("messages")
            if msgs:
                msg = msgs[0]
        if msg is None:
            return None
        return MessageSerializer(msg, context=self.context).data

    def get_unread(self, obj):
        return int(getattr(obj, "unread_count", 0) or 0)



class ConversationCreateSerializer(serializers.Serializer):
    listing_id = serializers.IntegerField(min_value=1)


class MessageCreateSerializer(serializers.Serializer):
    body = serializers.CharField(max_length=2000, trim_whitespace=True, allow_blank=False)
    client_msg_id = serializers.UUIDField(required=False, allow_null=True)


class ConversationReadSerializer(serializers.Serializer):
    last_read_message_id = serializers.IntegerField(min_value=1, required=False, allow_null=True)


class ReportCreateSerializer(serializers.Serializer):
    message_id = serializers.IntegerField(min_value=1, required=False, allow_null=True)
    reason = serializers.CharField(max_length=120, trim_whitespace=True)
    details = serializers.CharField(max_length=2000, trim_whitespace=True, required=False, allow_blank=True, default="")


class BlockCreateSerializer(serializers.Serializer):
    user_id = serializers.IntegerField(min_value=1)
