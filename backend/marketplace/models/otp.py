import hashlib
import hmac

from django.conf import settings
from django.db import models
from django.utils import timezone


class PhoneOTP(models.Model):
    id = models.BigAutoField(primary_key=True)
    phone = models.CharField(max_length=32, db_index=True)
    code_hash = models.CharField(max_length=64)
    expires_at = models.DateTimeField()
    attempts = models.PositiveIntegerField(default=0)
    consumed_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "phone_otps"
        indexes = [
            models.Index(fields=["phone", "-created_at"], name="idx_phone_otps_phone_created"),
        ]

    @staticmethod
    def hash_code(phone, code):
        payload = f"{settings.SECRET_KEY}:{phone}:{code}".encode()
        return hashlib.sha256(payload).hexdigest()

    @classmethod
    def issue(cls, phone, code, ttl_seconds=300):
        cls.objects.filter(phone=phone, consumed_at__isnull=True).update(
            consumed_at=timezone.now()
        )
        return cls.objects.create(
            phone=phone,
            code_hash=cls.hash_code(phone, code),
            expires_at=timezone.now() + timezone.timedelta(seconds=ttl_seconds),
        )

    @property
    def is_expired(self):
        return self.expires_at <= timezone.now()

    @property
    def is_consumed(self):
        return self.consumed_at is not None

    def verify_code(self, code):
        return hmac.compare_digest(self.code_hash, self.hash_code(self.phone, code))

    def consume(self):
        self.consumed_at = timezone.now()
        self.save(update_fields=["consumed_at"])
