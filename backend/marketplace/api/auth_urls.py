from django.urls import path

from .auth_views import (
    LogoutAllView,
    LogoutView,
    MeView,
    OTPRequestView,
    OTPVerifyView,
    PasswordLoginView,
    PasswordResetConfirmView,
    PasswordResetRequestView,
    RefreshView,
    RegisterView,
    RoleGrantView,
    SellerVerificationView,
    SessionView,
    SetPasswordView,
)

urlpatterns = [
    path("register/", RegisterView.as_view(), name="auth-register"),
    path("otp/request/", OTPRequestView.as_view(), name="auth-otp-request"),
    path("otp/verify/", OTPVerifyView.as_view(), name="auth-otp-verify"),
    path("password/login/", PasswordLoginView.as_view(), name="auth-password-login"),
    path("password/set/", SetPasswordView.as_view(), name="auth-password-set"),
    path(
        "password/reset/request/",
        PasswordResetRequestView.as_view(),
        name="auth-password-reset-request",
    ),
    path(
        "password/reset/confirm/",
        PasswordResetConfirmView.as_view(),
        name="auth-password-reset-confirm",
    ),
    path("refresh/", RefreshView.as_view(), name="auth-refresh"),
    path("session/", SessionView.as_view(), name="auth-session"),
    path("logout/", LogoutView.as_view(), name="auth-logout"),
    path("logout-all/", LogoutAllView.as_view(), name="auth-logout-all"),
    path("me/", MeView.as_view(), name="auth-me"),
    path("roles/", RoleGrantView.as_view(), name="auth-roles"),
    path("sellers/<int:user_id>/verify/", SellerVerificationView.as_view(), name="auth-seller-verify"),
]
