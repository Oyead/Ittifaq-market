from rest_framework import serializers

from marketplace.models import Category, Listing, Order, Payment, User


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
        fields = ["id", "name", "parent"]


class ListingSerializer(serializers.ModelSerializer):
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
        ]
        extra_kwargs = {"price": {"min_value": 0}}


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
            "created_at",
        ]
