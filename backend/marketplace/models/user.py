import phonenumbers
from django.conf import settings
from django.contrib.auth.models import AbstractBaseUser, BaseUserManager, PermissionsMixin
from django.db import models
from django.db.models import Q
from django.utils import timezone


class UserManager(BaseUserManager):
    use_in_migrations = True

    @staticmethod
    def normalize_phone(phone):
        if not phone:
            raise ValueError("A phone number is required")
        raw = str(phone).strip()
        if raw.startswith("00"):
            raw = f"+{raw[2:]}"

        parsed = None
        for candidate in (raw, raw if raw.startswith("+") else f"+{raw}"):
            try:
                candidate_parsed = phonenumbers.parse(candidate, None)
            except phonenumbers.NumberParseException:
                continue
            if phonenumbers.is_valid_number(candidate_parsed):
                parsed = candidate_parsed
                break

        if parsed is None:
            region = getattr(settings, "DEFAULT_PHONE_REGION", "EG")
            try:
                candidate_parsed = phonenumbers.parse(raw, region)
            except phonenumbers.NumberParseException as exc:
                raise ValueError("Invalid phone number") from exc
            if phonenumbers.is_valid_number(candidate_parsed):
                parsed = candidate_parsed

        if parsed is None:
            raise ValueError("Invalid phone number")
        return phonenumbers.format_number(parsed, phonenumbers.PhoneNumberFormat.E164)

    def create_user(self, phone, password=None, **extra_fields):
        phone = self.normalize_phone(phone)
        email = extra_fields.get("user_email")
        if email:
            extra_fields["user_email"] = self.normalize_email(email)
        extra_fields.setdefault("is_active", True)
        user = self.model(phone=phone, **extra_fields)
        if password:
            user.set_password(password)
        else:
            user.set_unusable_password()
        user.save(using=self._db)
        return user

    def create_superuser(self, phone, password=None, **extra_fields):
        extra_fields.setdefault("is_staff", True)
        extra_fields.setdefault("is_superuser", True)
        if not extra_fields.get("is_staff") or not extra_fields.get("is_superuser"):
            raise ValueError("Superuser must have is_staff and is_superuser set")
        return self.create_user(phone, password, **extra_fields)


class User(AbstractBaseUser, PermissionsMixin):
    user_id = models.BigAutoField(primary_key=True)
    phone = models.CharField(max_length=32, unique=True)
    user_email = models.EmailField(unique=True, null=True, blank=True)
    user_name = models.TextField()
    user_dob = models.DateField(null=True, blank=True)
    picture_url = models.TextField(null=True, blank=True)
    location = models.TextField(null=True, blank=True)
    is_verified = models.BooleanField(default=False)
    phone_verified_at = models.DateTimeField(null=True, blank=True)
    email_verified_at = models.DateTimeField(null=True, blank=True)
    is_active = models.BooleanField(default=True)
    is_staff = models.BooleanField(default=False)
    is_service_account = models.BooleanField(default=False)
    token_version = models.PositiveIntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)
    rating_avg = models.DecimalField(max_digits=3, decimal_places=2, default=0)
    rating_count = models.PositiveIntegerField(default=0)

    objects = UserManager()

    USERNAME_FIELD = "phone"
    REQUIRED_FIELDS = ["user_name"]
    EMAIL_FIELD = "user_email"

    class Meta:
        db_table = "users"
        constraints = [
            models.CheckConstraint(
                condition=Q(rating_avg__gte=0, rating_avg__lte=5),
                name="users_rating_avg_range",
            ),
            models.CheckConstraint(
                condition=Q(rating_count__gte=0),
                name="users_rating_count_nonnegative",
            ),
        ]
        indexes = [
            models.Index(fields=["created_at"], name="idx_users_created_at"),
        ]

    def __str__(self):
        return self.user_name or self.phone

    @property
    def email(self):
        return self.user_email

    def get_full_name(self):
        return self.user_name

    def get_short_name(self):
        return self.user_name

    @property
    def roles(self):
        now = timezone.now()
        return set(
            self.role_assignments.filter(revoked_at__isnull=True)
            .filter(Q(expires_at__isnull=True) | Q(expires_at__gte=now))
            .values_list("role", flat=True)
        )

    def has_role(self, role):
        now = timezone.now()
        return self.role_assignments.filter(
            role=role,
            revoked_at__isnull=True,
        ).filter(Q(expires_at__isnull=True) | Q(expires_at__gte=now)).exists()

    def has_any_role(self, *roles):
        return any(self.has_role(role) for role in roles)

    @property
    def seller_tier(self):
        profile = getattr(self, "seller_profile", None)
        return profile.tier if profile else None
