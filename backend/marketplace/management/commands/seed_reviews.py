from datetime import timedelta

from django.conf import settings
from django.core.management.base import BaseCommand, CommandError
from django.db import transaction
from django.utils import timezone

from marketplace.models import Listing, Order, Review, User
from marketplace.services.review_service import recompute_seller_rating


BUYERS = [
    ("+201002000001", "Noor Ahmed", "noors@example.com"),
    ("+201002000002", "Hind Mansour", "hind@example.com"),
    ("+201002000003", "Yousef Karim", "yousef@example.com"),
    ("+201002000004", "Mariam Saleh", "mariam@example.com"),
    ("+201002000005", "Faisal Rahman", "faisal@example.com"),
    ("+201002000006", "Reem Haddad", "reem@example.com"),
]

REVIEWS = [
    {
        "listing": "brass-lantern",
        "buyer": 0,
        "rating": 5,
        "days_ago": 18,
        "body": "Packed beautifully and exactly as described. The lantern throws the loveliest pattern on the wall.",
        "reply": "Thank you, Noor. I'm so glad it found a good corner.",
    },
    {
        "listing": "ceramic-tagine",
        "buyer": 3,
        "rating": 5,
        "days_ago": 40,
        "body": "A beautiful piece and a very honest listing about the small chip. Dinner tasted better in it.",
        "reply": "That is the best compliment. Thank you, Mariam.",
    },
    {
        "listing": "embroidered-linen-abaya",
        "buyer": 1,
        "rating": 5,
        "days_ago": 32,
        "body": "The fabric is even softer in person. Sara answered every question and the alterations were perfect.",
        "reply": "It was a pleasure. Enjoy the cooler evenings!",
    },
    {
        "listing": "linen-shirt",
        "buyer": 5,
        "rating": 5,
        "days_ago": 70,
        "body": "Exactly the relaxed fit I wanted. The colour is a soft cream, not yellow at all.",
        "reply": "Cream linen is hard to photograph — thank you for the kind note.",
    },
    {
        "listing": "vintage-film-camera",
        "buyer": 2,
        "rating": 4,
        "days_ago": 36,
        "body": "Camera works well and the lens is clean. Shipping took an extra day, but the packing was excellent.",
        "reply": "Thanks for the patience — the courier had a delay that week.",
    },
    {
        "listing": "mid-century-lamp",
        "buyer": 4,
        "rating": 5,
        "days_ago": 52,
        "body": "Omar rewired it properly and included the original switch. Warm light, solid base, no surprises.",
        "reply": "Glad the lamp is useful. The original switch is a nice little detail.",
    },
]


class Command(BaseCommand):
    help = "Seed reviews backed by completed orders for the showcase sellers."

    def add_arguments(self, parser):
        parser.add_argument(
            "--force",
            action="store_true",
            help="Allow seeding when DEBUG is disabled.",
        )

    def handle(self, *args, **options):
        if not settings.DEBUG and not options["force"]:
            raise CommandError("Refusing to seed with DEBUG=False; pass --force to override.")

        now = timezone.now()
        created_reviews = 0
        updated_reviews = 0
        missing = []
        sellers = set()

        with transaction.atomic():
            buyers = [self._get_buyer(phone, name, email) for phone, name, email in BUYERS]

            for spec in REVIEWS:
                listing = Listing.objects.filter(slug=spec["listing"]).first()
                if listing is None:
                    missing.append(spec["listing"])
                    continue

                buyer = buyers[spec["buyer"]]
                order, order_created = Order.objects.get_or_create(
                    listing=listing,
                    buyer=buyer,
                    defaults={
                        "seller": listing.seller,
                        "price": listing.price,
                        "status": Order.Status.COMPLETED,
                        "fulfillment_method": Order.FulfillmentMethod.DELIVERY,
                        "completed_at": now - timedelta(days=spec["days_ago"]),
                    },
                )
                if not order_created:
                    changed = []
                    if order.status != Order.Status.COMPLETED:
                        order.status = Order.Status.COMPLETED
                        order.completed_at = now - timedelta(days=spec["days_ago"])
                        changed.extend(["status", "completed_at"])
                    if order.seller_id != listing.seller_id:
                        order.seller = listing.seller
                        changed.append("seller")
                    if changed:
                        order.save(update_fields=[*changed, "updated_at"])

                review, review_created = Review.objects.get_or_create(
                    order=order,
                    defaults={
                        "listing": listing,
                        "seller": listing.seller,
                        "buyer": buyer,
                        "rating": spec["rating"],
                        "body": spec["body"],
                        "reply": spec["reply"],
                        "reply_at": now - timedelta(days=spec["days_ago"] - 1)
                        if spec["reply"]
                        else None,
                    },
                )
                if review_created:
                    created_reviews += 1
                else:
                    updated_reviews += 1
                Review.objects.filter(pk=review.pk).update(
                    created_at=now - timedelta(days=spec["days_ago"]),
                    updated_at=now - timedelta(days=spec["days_ago"]),
                )
                sellers.add(listing.seller_id)

            for seller_id in sellers:
                recompute_seller_rating(seller_id)

        if missing:
            self.stderr.write(
                self.style.WARNING(
                    "Skipped reviews for missing listings: " + ", ".join(sorted(missing))
                )
            )

        self.stdout.write(
            self.style.SUCCESS(
                f"Seeded {created_reviews} new reviews ({updated_reviews} already present) "
                f"across {len(sellers)} sellers."
            )
        )

    def _get_buyer(self, phone, name, email):
        user = User.objects.filter(phone=phone).first()
        if user is None:
            user = User.objects.create_user(
                phone=phone,
                user_name=name,
                user_email=email,
                location="Cairo, Egypt",
            )
        user.is_verified = True
        user.phone_verified_at = user.phone_verified_at or timezone.now()
        user.save(update_fields=["is_verified", "phone_verified_at"])
        return user
