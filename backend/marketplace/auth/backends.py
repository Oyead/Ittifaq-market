from django.contrib.auth import get_user_model
from django.contrib.auth.backends import BaseBackend

from marketplace.models.user import UserManager


class EmailOrPhoneBackend(BaseBackend):
    def authenticate(self, request, username=None, password=None, **kwargs):
        UserModel = get_user_model()
        identifier = username or kwargs.get("phone") or kwargs.get("user_email")
        if not identifier or not password:
            return None

        candidates = []
        try:
            candidates.append(UserManager.normalize_phone(identifier))
        except ValueError:
            pass
        candidates.append(identifier)

        user = None
        for value in dict.fromkeys(candidates):
            lookup = {"phone": value} if value.startswith("+") else {"user_email__iexact": value}
            user = UserModel.objects.filter(**lookup).first()
            if user:
                break

        if user and user.check_password(password) and self.user_can_authenticate(user):
            return user
        return None

    def user_can_authenticate(self, user):
        return getattr(user, "is_active", False)

    def get_user(self, user_id):
        UserModel = get_user_model()
        try:
            return UserModel.objects.get(pk=user_id)
        except UserModel.DoesNotExist:
            return None
