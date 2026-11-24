from django.db import models
from django.db.models import Q


class User(models.Model):
    user_id = models.BigAutoField(primary_key=True)
    user_email = models.TextField(unique=True)
    user_name = models.TextField()
    user_dob = models.DateField(null=True, blank=True)
    password_hash = models.TextField()
    picture_url = models.TextField(null=True, blank=True)
    phone = models.TextField(unique=True, null=True, blank=True)
    location = models.TextField(null=True, blank=True)
    is_verified = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    rating_avg = models.DecimalField(max_digits=3, decimal_places=2, default=0)
    rating_count = models.PositiveIntegerField(default=0)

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
