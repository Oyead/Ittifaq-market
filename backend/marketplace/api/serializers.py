from rest_framework import serializers

from marketplace.models import Category, Listing, Order, Payment, Role, User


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
    class Meta:
        model = Category
        fields = ["id", "name", "parent", "risk_level", "requires_preapproval"]


class ListingSerializer(serializers.ModelSerializer):
    seller = UserPublicSerializer(read_only=True)

    class Meta:
        model = Listing
        fields = [
            "listing_id",
            "price",
            "category",
            "seller",
            "description",
            "picture_url",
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


class ListingWriteSerializer(serializers.ModelSerializer):
    class Meta:
        model = Listing
        fields = [
            "price",
            "category",
            "description",
            "picture_url",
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
