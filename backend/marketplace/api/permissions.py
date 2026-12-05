from rest_framework.permissions import SAFE_METHODS, BasePermission

from marketplace.models import Role

STAFF_ROLES = {
    Role.MODERATOR,
    Role.SUPPORT,
    Role.FINANCE,
    Role.ADMIN,
    Role.SUPERADMIN,
    Role.COMPLIANCE,
    Role.OPERATIONS,
    Role.ANALYST,
}


def _roles(user):
    if not user or not user.is_authenticated:
        return set()
    return user.roles


class HasRole(BasePermission):
    role = None

    def has_permission(self, request, view):
        return self.role in _roles(request.user)


class IsBuyer(HasRole):
    role = Role.BUYER


class IsSeller(HasRole):
    role = Role.SELLER


class IsModerator(HasRole):
    role = Role.MODERATOR


class IsSupport(HasRole):
    role = Role.SUPPORT


class IsFinance(HasRole):
    role = Role.FINANCE


class IsAdmin(HasRole):
    role = Role.ADMIN


class IsSuperAdmin(HasRole):
    role = Role.SUPERADMIN


class IsStaffRole(BasePermission):
    def has_permission(self, request, view):
        user = request.user
        return bool(
            user
            and user.is_authenticated
            and (user.is_staff or bool(_roles(user) & STAFF_ROLES))
        )


class IsVerifiedUser(BasePermission):
    message = "Phone verification is required."

    def has_permission(self, request, view):
        user = request.user
        return bool(
            user
            and user.is_authenticated
            and user.phone_verified_at
            and not user.is_service_account
        )


class CanCreateListing(IsVerifiedUser):
    def has_permission(self, request, view):
        if not super().has_permission(request, view):
            return False
        return bool(_roles(request.user) & {Role.BUYER, Role.SELLER})


class CanManageCategories(IsStaffRole):
    def has_permission(self, request, view):
        if request.method in SAFE_METHODS:
            return True
        return bool(_roles(request.user) & {Role.ADMIN, Role.SUPERADMIN})


class CanManageRoles(BasePermission):
    def has_permission(self, request, view):
        return bool(_roles(request.user) & {Role.ADMIN, Role.SUPERADMIN})


class IsSelfOrStaff(BasePermission):
    def has_object_permission(self, request, view, obj):
        user = request.user
        if not user or not user.is_authenticated:
            return False
        return obj.pk == user.pk or bool(_roles(user) & STAFF_ROLES)


class IsListingOwnerOrStaff(BasePermission):
    def has_object_permission(self, request, view, obj):
        user = request.user
        if not user or not user.is_authenticated:
            return False
        if obj.seller_id == user.pk:
            return True
        return bool(_roles(user) & {Role.MODERATOR, Role.ADMIN, Role.SUPERADMIN})


class IsOrderParticipant(BasePermission):
    def has_object_permission(self, request, view, obj):
        user = request.user
        if not user or not user.is_authenticated:
            return False
        if obj.buyer_id == user.pk or obj.seller_id == user.pk:
            return True
        return bool(_roles(user) & STAFF_ROLES)


class IsOrderBuyer(BasePermission):
    def has_object_permission(self, request, view, obj):
        return bool(
            request.user
            and request.user.is_authenticated
            and obj.buyer_id == request.user.pk
        )


class IsOrderSeller(BasePermission):
    def has_object_permission(self, request, view, obj):
        return bool(
            request.user
            and request.user.is_authenticated
            and obj.seller_id == request.user.pk
        )


class IsReviewSeller(BasePermission):
    def has_object_permission(self, request, view, obj):
        return bool(
            request.user
            and request.user.is_authenticated
            and obj.seller_id == request.user.pk
        )


class CanViewPayment(BasePermission):
    def has_object_permission(self, request, view, obj):
        user = request.user
        if not user or not user.is_authenticated:
            return False
        if obj.order.buyer_id == user.pk or obj.order.seller_id == user.pk:
            return True
        return bool(_roles(user) & {Role.FINANCE, Role.ADMIN, Role.SUPERADMIN, Role.SUPPORT})


class CanRefundPayment(BasePermission):
    def has_permission(self, request, view):
        return bool(_roles(request.user) & {Role.FINANCE, Role.ADMIN, Role.SUPERADMIN})


class CanModerateListing(BasePermission):
    def has_permission(self, request, view):
        return bool(
            _roles(request.user) & {Role.MODERATOR, Role.ADMIN, Role.SUPERADMIN}
        )
