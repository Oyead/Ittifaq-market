from datetime import date, timedelta
from decimal import Decimal

from django.conf import settings
from django.core.management.base import BaseCommand, CommandError
from django.db import transaction
from django.utils import timezone

from marketplace.models import (
    AuditEvent,
    Category,
    Listing,
    Order,
    Payment,
    PhoneOTP,
    Review,
    Role,
    SellerProfile,
    User,
    grant_role,
)


class Command(BaseCommand):
    help = "Seed deterministic development data for the marketplace."

    def add_arguments(self, parser):
        parser.add_argument(
            "--reset",
            action="store_true",
            help="Delete existing marketplace data before seeding.",
        )
        parser.add_argument(
            "--force",
            action="store_true",
            help="Allow seeding when DEBUG is disabled.",
        )

    def handle(self, *args, **options):
        if not settings.DEBUG and not options["force"]:
            raise CommandError("Refusing to seed with DEBUG=False; pass --force to override.")

        with transaction.atomic():
            if options["reset"]:
                self._clear()
            elif User.objects.exists():
                raise CommandError("Database already has users; pass --reset to replace them.")

            users = self._create_users()
            categories = self._create_categories()
            listings = self._create_listings(users, categories)
            orders = self._create_orders(users, listings)
            payments = self._create_payments(orders)

        self.stdout.write(
            self.style.SUCCESS(
                f"Seeded {len(users)} users, {len(categories)} categories, "
                f"{len(listings)} listings, {len(orders)} orders, "
                f"{len(payments)} payments."
            )
        )

    def _clear(self):
        Review.objects.all().delete()
        Payment.objects.all().delete()
        Order.objects.all().delete()
        Listing.objects.all().delete()
        Category.objects.all().delete()
        PhoneOTP.objects.all().delete()
        AuditEvent.objects.all().delete()
        User.objects.all().delete()

    def _create_users(self):
        specs = [
            ("layla@example.com", "+971501000001", "Layla Hassan", date(1992, 4, 12), "Dubai, UAE", True, "4.80", 23),
            ("omar@example.com", "+971501000002", "Omar Al-Farsi", date(1988, 9, 3), "Abu Dhabi, UAE", True, "4.60", 17),
            ("sara@example.com", "+966501000003", "Sara Mahmoud", date(1995, 1, 22), "Riyadh, Saudi Arabia", True, "4.90", 31),
            ("khalid@example.com", "+97433123456", "Khalid Nasser", date(1990, 11, 5), "Doha, Qatar", False, "4.20", 8),
            ("nour@example.com", "+201001234567", "Nour Ibrahim", date(1997, 6, 18), "Cairo, Egypt", True, "4.70", 14),
            ("youssef@example.com", "+962791234567", "Youssef Saleh", date(1985, 3, 30), "Amman, Jordan", False, "3.90", 5),
        ]
        users = []
        for email, phone, name, dob, location, verified, rating_avg, rating_count in specs:
            user = User.objects.create_user(
                phone=phone,
                user_email=email,
                user_name=name,
                user_dob=dob,
                picture_url=f"/media/avatars/{email.split('@')[0]}.jpg",
                location=location,
                is_verified=verified,
                phone_verified_at=timezone.now() if verified else None,
                rating_avg=Decimal(rating_avg),
                rating_count=rating_count,
            )
            grant_role(user, Role.SELLER, reason="Seeded seller")
            profile = user.seller_profile
            profile.status = SellerProfile.Status.ACTIVE
            profile.tier = (
                SellerProfile.Tier.ESTABLISHED if verified else SellerProfile.Tier.VERIFIED
            )
            profile.active_listing_limit = SellerProfile.TIER_LIMITS[profile.tier]
            profile.id_verified = verified
            profile.address_verified = verified
            profile.payout_verified = verified
            profile.save()
            users.append(user)
        return users

    def _create_categories(self):
        root_names = [
            "Vehicles",
            "Property",
            "Electronics",
            "Furniture",
            "Jobs",
            "Services",
            "Fashion",
            "Pets",
        ]
        high_risk = {"Vehicles", "Property", "Electronics"}
        roots = Category.objects.bulk_create(
            [
                Category(
                    name=name,
                    risk_level=(
                        Category.RiskLevel.HIGH if name in high_risk else Category.RiskLevel.LOW
                    ),
                    requires_preapproval=name in {"Vehicles", "Property"},
                )
                for name in root_names
            ]
        )
        by_name = {category.name: category for category in roots}

        child_specs = [
            ("Cars", "Vehicles"),
            ("Motorcycles", "Vehicles"),
            ("Apartments", "Property"),
            ("Villas", "Property"),
            ("Mobile Phones", "Electronics"),
            ("Laptops", "Electronics"),
            ("Living Room", "Furniture"),
            ("Full Time", "Jobs"),
            ("Home Repair", "Services"),
            ("Watches", "Fashion"),
            ("Dogs", "Pets"),
        ]
        children = Category.objects.bulk_create(
            [Category(name=name, parent=by_name[parent]) for name, parent in child_specs]
        )
        return roots + children

    def _create_listings(self, users, categories):
        by_name = {category.name: category for category in categories}
        now = timezone.now()
        specs = [
            (0, "Cars", "42500.00", "active", "used", "Dubai, UAE", "Well maintained sedan with full service history.", "cars-1.jpg", 21),
            (1, "Apartments", "8500.00", "active", None, "Abu Dhabi, UAE", "Furnished two bedroom apartment near the corniche.", "apartments-1.jpg", 30),
            (2, "Mobile Phones", "1800.00", "active", "new", "Riyadh, Saudi Arabia", "Unlocked flagship phone, sealed box.", "phones-1.jpg", 14),
            (3, "Laptops", "3200.00", "sold", "used", "Doha, Qatar", "Developer laptop with upgraded memory.", "laptops-1.jpg", 10),
            (4, "Living Room", "950.00", "active", "used", "Cairo, Egypt", "Three piece sofa in good condition.", "furniture-1.jpg", 18),
            (5, "Watches", "2400.00", "draft", "new", "Amman, Jordan", "Automatic watch with box and papers.", "watches-1.jpg", 40),
            (0, "Motorcycles", "12000.00", "active", "used", "Dubai, UAE", "Sport bike, low mileage, recent tyres.", "motorcycles-1.jpg", 25),
            (1, "Villas", "15000.00", "expired", None, "Abu Dhabi, UAE", "Four bedroom villa with private pool.", "villas-1.jpg", -3),
            (2, "Dogs", "700.00", "active", None, "Riyadh, Saudi Arabia", "Puppies looking for a loving home.", "pets-1.jpg", 12),
            (3, "Full Time", "0.00", "active", None, "Doha, Qatar", "Hiring backend engineers for a product team.", "jobs-1.jpg", 35),
            (4, "Home Repair", "150.00", "active", None, "Cairo, Egypt", "Experienced handyman for repairs and fitting.", "services-1.jpg", 16),
            (5, "Cars", "18900.00", "removed", "used", "Amman, Jordan", "Compact hatchback, single owner.", "cars-2.jpg", 8),
        ]
        return Listing.objects.bulk_create(
            [
                Listing(
                    seller=users[seller_index],
                    category=by_name[category_name],
                    price=Decimal(price),
                    status=status,
                    condition=condition,
                    location=location,
                    description=description,
                    picture_url=f"/media/listings/{image}",
                    expires_at=now + timedelta(days=expires_in_days),
                    moderation_status=(
                        Listing.ModerationStatus.AUTO_APPROVED
                        if status == "active"
                        else Listing.ModerationStatus.PENDING_REVIEW
                    ),
                    published_at=now if status == "active" else None,
                )
                for seller_index, category_name, price, status, condition, location, description, image, expires_in_days in specs
            ]
        )

    def _create_orders(self, users, listings):
        now = timezone.now()
        specs = [
            (0, 1, "completed", "pickup", "12 Marina Walk, Dubai", now - timedelta(days=5), None),
            (1, 2, "paid", "delivery", "44 Corniche Road, Abu Dhabi", None, None),
            (2, 3, "fulfilled", "shipping", "7 King Fahd Road, Riyadh", None, None),
            (3, 4, "completed", "pickup", "9 Al Sadd Street, Doha", now - timedelta(days=12), None),
            (4, 5, "pending", "delivery", "21 Nile Street, Cairo", None, None),
            (6, 4, "cancelled", "pickup", "3 Jumeirah Road, Dubai", None, now - timedelta(days=2)),
            (8, 0, "refunded", "shipping", "15 Olaya Street, Riyadh", None, None),
            (10, 1, "paid", "delivery", "5 Tahrir Square, Cairo", None, None),
        ]
        return Order.objects.bulk_create(
            [
                Order(
                    listing=listings[listing_index],
                    price=listings[listing_index].price,
                    seller=listings[listing_index].seller,
                    buyer=users[buyer_index],
                    status=status,
                    location=address,
                    fulfillment_method=fulfillment_method,
                    completed_at=completed_at,
                    cancelled_at=cancelled_at,
                )
                for listing_index, buyer_index, status, fulfillment_method, address, completed_at, cancelled_at in specs
            ]
        )

    def _create_payments(self, orders):
        specs = [
            (0, "payment", "card", "42500.00", "captured", "PayTabs", "PT-1001"),
            (1, "payment", "bank_transfer", "8500.00", "authorized", "Telr", "TL-1002"),
            (2, "payment", "wallet", "1800.00", "captured", "HyperPay", "HP-1003"),
            (3, "payment", "card", "3200.00", "captured", "PayTabs", "PT-1004"),
            (3, "refund", "card", "500.00", "refunded", "PayTabs", "PT-1005"),
            (4, "payment", "cash", "950.00", "pending", "Cash", "CASH-1006"),
            (5, "payment", "card", "12000.00", "failed", "Telr", "TL-1007"),
            (6, "payment", "bank_transfer", "700.00", "refunded", "HyperPay", "HP-1008"),
            (6, "payment", "bank_transfer", "700.00", "captured", "HyperPay", "HP-1009"),
            (7, "payment", "card", "150.00", "captured", "PayTabs", "PT-1010"),
        ]
        return Payment.objects.bulk_create(
            [
                Payment(
                    order=orders[order_index],
                    type=payment_type,
                    method=method,
                    price=Decimal(price),
                    status=status,
                    provider=provider,
                    provider_ref=provider_ref,
                )
                for order_index, payment_type, method, price, status, provider, provider_ref in specs
            ]
        )
