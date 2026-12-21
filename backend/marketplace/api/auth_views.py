from django.contrib.auth import logout
from django.utils.decorators import method_decorator
from django.views.decorators.csrf import ensure_csrf_cookie
from rest_framework import serializers, status
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from marketplace.api.permissions import CanManageRoles, IsStaffRole
from marketplace.api.serializers import UserSelfSerializer
from marketplace.auth import services, tokens
from marketplace.auth.authentication import SESSION_TOKEN_VERSION_KEY
from marketplace.auth.services import OTPError
from marketplace.models import (
    AuditEvent,
    RefreshTokenFamily,
    Role,
    SellerProfile,
    User,
    grant_role,
    revoke_role,
)
from marketplace.models.user import UserManager


class RegisterSerializer(serializers.Serializer):
    user_name = serializers.CharField(max_length=200)
    user_email = serializers.EmailField()
    phone = serializers.CharField(max_length=32)
    password = serializers.CharField(write_only=True)

    def validate_phone(self, value):
        try:
            return UserManager.normalize_phone(value)
        except ValueError as exc:
            raise serializers.ValidationError(str(exc)) from exc


class OTPVerifySerializer(serializers.Serializer):
    code = serializers.CharField(min_length=4, max_length=8)


class PasswordLoginSerializer(serializers.Serializer):
    identifier = serializers.CharField(max_length=255)
    password = serializers.CharField(write_only=True)


class SetPasswordSerializer(serializers.Serializer):
    password = serializers.CharField(write_only=True)


class PasswordResetRequestSerializer(serializers.Serializer):
    email = serializers.EmailField(max_length=255)


class PasswordResetConfirmSerializer(serializers.Serializer):
    token = serializers.CharField(min_length=20, max_length=128)
    password = serializers.CharField(write_only=True)


class RoleGrantSerializer(serializers.Serializer):
    user_id = serializers.IntegerField()
    role = serializers.ChoiceField(choices=Role.choices)

    def validate_role(self, value):
        if value == Role.SUPERADMIN and not self.context["request"].user.has_role(Role.SUPERADMIN):
            raise serializers.ValidationError("Only a superadmin can grant superadmin")
        return value


class SellerVerificationSerializer(serializers.Serializer):
    status = serializers.ChoiceField(choices=SellerProfile.Status.choices, required=False)
    tier = serializers.ChoiceField(choices=SellerProfile.Tier.choices, required=False)
    id_verified = serializers.BooleanField(required=False)
    address_verified = serializers.BooleanField(required=False)
    payout_verified = serializers.BooleanField(required=False)
    manually_approved = serializers.BooleanField(required=False)


def _origin_forbidden(request):
    if tokens.is_allowed_origin(request):
        return None
    return Response(
        {"detail": "Origin is not allowed"}, status=status.HTTP_403_FORBIDDEN
    )


def _token_response(user, request, session, http_status=status.HTTP_200_OK):
    access_token, raw_token, _ = session
    payload = {
        "accessToken": access_token,
        "user": UserSelfSerializer(user, context={"request": request}).data,
    }
    response = Response(payload, status=http_status)
    tokens.set_refresh_cookie(response, raw_token)
    return response


@method_decorator(ensure_csrf_cookie, name="dispatch")
class RegisterView(APIView):
    authentication_classes = []
    permission_classes = [AllowAny]
    throttle_scope = "auth"

    def post(self, request):
        forbidden = _origin_forbidden(request)
        if forbidden:
            return forbidden
        serializer = RegisterSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        try:
            user = services.register_user(**serializer.validated_data)
        except OTPError as exc:
            return Response({"detail": str(exc)}, status=status.HTTP_400_BAD_REQUEST)
        from django.contrib.auth import login

        login(request, user, backend="marketplace.auth.backends.EmailOrPhoneBackend")
        request.session[SESSION_TOKEN_VERSION_KEY] = user.token_version
        session = tokens.create_session(user, request)
        AuditEvent.objects.create(
            actor=user, action="auth.register", target_type="user", target_id=str(user.pk)
        )
        return _token_response(user, request, session)


@method_decorator(ensure_csrf_cookie, name="dispatch")
class OTPRequestView(APIView):
    permission_classes = [IsAuthenticated]
    throttle_scope = "otp"

    def post(self, request):
        try:
            result = services.request_otp(request.user.phone)
        except OTPError as exc:
            return Response({"detail": str(exc)}, status=status.HTTP_429_TOO_MANY_REQUESTS)
        return Response({"detail": "Verification code sent", **result})


@method_decorator(ensure_csrf_cookie, name="dispatch")
class OTPVerifyView(APIView):
    permission_classes = [IsAuthenticated]
    throttle_scope = "otp"

    def post(self, request):
        serializer = OTPVerifySerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        try:
            user = services.verify_phone(request, serializer.validated_data["code"])
        except OTPError as exc:
            return Response({"detail": str(exc)}, status=status.HTTP_400_BAD_REQUEST)
        return Response(UserSelfSerializer(user, context={"request": request}).data)


@method_decorator(ensure_csrf_cookie, name="dispatch")
class PasswordLoginView(APIView):
    authentication_classes = []
    permission_classes = [AllowAny]
    throttle_scope = "auth"

    def post(self, request):
        forbidden = _origin_forbidden(request)
        if forbidden:
            return forbidden
        serializer = PasswordLoginSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data
        user = services.authenticate_password(data["identifier"], data["password"])
        if not user:
            return Response({"detail": "Invalid credentials"}, status=status.HTTP_400_BAD_REQUEST)
        from django.contrib.auth import login

        login(request, user, backend="marketplace.auth.backends.EmailOrPhoneBackend")
        request.session[SESSION_TOKEN_VERSION_KEY] = user.token_version
        session = tokens.create_session(user, request)
        AuditEvent.objects.create(
            actor=user, action="auth.login", target_type="user", target_id=str(user.pk)
        )
        return _token_response(user, request, session)


PASSWORD_RESET_REQUEST_DETAIL = (
    "If an account exists for that email, a password reset link has been sent."
)


@method_decorator(ensure_csrf_cookie, name="dispatch")
class PasswordResetRequestView(APIView):
    authentication_classes = []
    permission_classes = [AllowAny]
    throttle_scope = "auth"

    def post(self, request):
        forbidden = _origin_forbidden(request)
        if forbidden:
            return forbidden
        serializer = PasswordResetRequestSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        services.request_password_reset(serializer.validated_data["email"])
        return Response({"detail": PASSWORD_RESET_REQUEST_DETAIL})


@method_decorator(ensure_csrf_cookie, name="dispatch")
class PasswordResetConfirmView(APIView):
    authentication_classes = []
    permission_classes = [AllowAny]
    throttle_scope = "auth"

    def post(self, request):
        forbidden = _origin_forbidden(request)
        if forbidden:
            return forbidden
        serializer = PasswordResetConfirmSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data
        try:
            services.confirm_password_reset(data["token"], data["password"])
        except OTPError as exc:
            return Response({"detail": str(exc)}, status=status.HTTP_400_BAD_REQUEST)
        return Response({"detail": "Password has been reset. You can sign in now."})


class RefreshView(APIView):
    authentication_classes = []
    permission_classes = [AllowAny]
    throttle_scope = "refresh"

    def post(self, request):
        forbidden = _origin_forbidden(request)
        if forbidden:
            return forbidden
        raw_token = tokens.read_refresh_cookie(request)
        if not raw_token:
            response = Response(
                {"detail": "Refresh token is missing"},
                status=status.HTTP_401_UNAUTHORIZED,
            )
            tokens.clear_refresh_cookie(response)
            return response
        try:
            access_token, new_raw_token, family = tokens.rotate_refresh(
                raw_token, request
            )
        except tokens.RefreshError as exc:
            response = Response(
                {"detail": str(exc)}, status=status.HTTP_401_UNAUTHORIZED
            )
            tokens.clear_refresh_cookie(response)
            return response

        user = User.objects.get(pk=family.user_id)
        payload = {
            "accessToken": access_token,
            "user": UserSelfSerializer(user, context={"request": request}).data,
        }
        response = Response(payload)
        tokens.set_refresh_cookie(response, new_raw_token)
        return response


class SessionView(APIView):
    """Read-only session bootstrap for SSR.

    Validates the refresh cookie and returns {accessToken, user} WITHOUT
    rotating the refresh token and WITHOUT setting a Set-Cookie. This is safe
    to call from a Next.js Server Component render (which cannot persist
    Set-Cookie). The client follows up with /auth/refresh (via the BFF route)
    to rotate/persist the cookie.
    """

    authentication_classes = []
    permission_classes = [AllowAny]
    throttle_scope = "refresh"

    def post(self, request):
        forbidden = _origin_forbidden(request)
        if forbidden:
            return forbidden
        raw_token = tokens.read_refresh_cookie(request)
        if not raw_token:
            return Response(
                {"detail": "Refresh token is missing"},
                status=status.HTTP_401_UNAUTHORIZED,
            )
        try:
            access_token, user = tokens.read_session(raw_token)
        except tokens.RefreshError as exc:
            return Response(
                {"detail": str(exc)}, status=status.HTTP_401_UNAUTHORIZED
            )

        return Response(
            {
                "accessToken": access_token,
                "user": UserSelfSerializer(user, context={"request": request}).data,
            }
        )


class LogoutView(APIView):
    authentication_classes = []
    permission_classes = [AllowAny]

    def post(self, request):
        forbidden = _origin_forbidden(request)
        if forbidden:
            return forbidden
        raw_token = tokens.read_refresh_cookie(request)
        if raw_token:
            tokens.revoke_family_for_raw_token(
                raw_token, RefreshTokenFamily.RevokedReason.LOGOUT
            )
        logout(request._request)
        response = Response(status=status.HTTP_204_NO_CONTENT)
        tokens.clear_refresh_cookie(response)
        return response


class LogoutAllView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        forbidden = _origin_forbidden(request)
        if forbidden:
            return forbidden
        tokens.revoke_all(request.user, RefreshTokenFamily.RevokedReason.LOGOUT_ALL)
        AuditEvent.objects.create(
            actor=request.user,
            action="auth.logout_all",
            target_type="user",
            target_id=str(request.user.pk),
        )
        logout(request._request)
        response = Response(status=status.HTTP_204_NO_CONTENT)
        tokens.clear_refresh_cookie(response)
        return response


class MeView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        return Response(UserSelfSerializer(request.user, context={"request": request}).data)

    def patch(self, request):
        serializer = UserSelfSerializer(
            request.user, data=request.data, partial=True, context={"request": request}
        )
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data)


class SetPasswordView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        serializer = SetPasswordSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        try:
            user = services.set_password(
                request.user, serializer.validated_data["password"], request=request
            )
        except OTPError as exc:
            return Response({"detail": str(exc)}, status=status.HTTP_400_BAD_REQUEST)
        session = tokens.create_session(user, request)
        AuditEvent.objects.create(
            actor=user,
            action="auth.password_change",
            target_type="user",
            target_id=str(user.pk),
        )
        response = _token_response(user, request, session)
        response.data["detail"] = "Password updated"
        return response


class RoleGrantView(APIView):
    permission_classes = [CanManageRoles]

    def post(self, request):
        serializer = RoleGrantSerializer(data=request.data, context={"request": request})
        serializer.is_valid(raise_exception=True)
        from marketplace.models import User

        user = User.objects.filter(pk=serializer.validated_data["user_id"]).first()
        if not user:
            return Response({"detail": "User not found"}, status=status.HTTP_404_NOT_FOUND)
        role = serializer.validated_data["role"]
        grant_role(user, role, granted_by=request.user, reason="Granted via API")
        AuditEvent.objects.create(
            actor=request.user,
            action="role.grant",
            target_type="user",
            target_id=str(user.pk),
            metadata={"role": role},
        )
        return Response({"user_id": user.pk, "role": role, "roles": sorted(user.roles)})

    def delete(self, request):
        serializer = RoleGrantSerializer(data=request.data, context={"request": request})
        serializer.is_valid(raise_exception=True)
        from marketplace.models import User

        user = User.objects.filter(pk=serializer.validated_data["user_id"]).first()
        if not user:
            return Response({"detail": "User not found"}, status=status.HTTP_404_NOT_FOUND)
        role = serializer.validated_data["role"]
        revoke_role(user, role)
        AuditEvent.objects.create(
            actor=request.user,
            action="role.revoke",
            target_type="user",
            target_id=str(user.pk),
            metadata={"role": role},
        )
        return Response(status=status.HTTP_204_NO_CONTENT)


class SellerVerificationView(APIView):
    permission_classes = [IsStaffRole]

    def post(self, request, user_id):
        profile = SellerProfile.objects.filter(user_id=user_id).first()
        if not profile:
            return Response({"detail": "Seller profile not found"}, status=404)
        serializer = SellerVerificationSerializer(data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        audit_data = dict(serializer.validated_data)
        tier = serializer.validated_data.pop("tier", None)
        for field, value in serializer.validated_data.items():
            setattr(profile, field, value)
        if tier:
            profile.set_tier(tier)
        if serializer.validated_data.get("status") == SellerProfile.Status.ACTIVE:
            from django.utils import timezone

            profile.approved_at = timezone.now()
            profile.approved_by = request.user
        profile.save()
        AuditEvent.objects.create(
            actor=request.user,
            action="seller.verify",
            target_type="seller_profile",
            target_id=str(profile.pk),
            metadata=audit_data,
        )
        return Response(
            {
                "user_id": user_id,
                "status": profile.status,
                "tier": profile.tier,
                "active_listing_limit": profile.active_listing_limit,
            }
        )
