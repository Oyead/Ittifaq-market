from django.db.models.signals import post_save
from django.dispatch import receiver

from .models import Role, SellerProfile, grant_role
from .models.user import User


@receiver(post_save, sender=User)
def provision_new_user(sender, instance, created, raw, **kwargs):
    if not created or raw:
        return
    grant_role(instance, Role.BUYER, reason="Default role on registration")
    SellerProfile.objects.get_or_create(user=instance)
