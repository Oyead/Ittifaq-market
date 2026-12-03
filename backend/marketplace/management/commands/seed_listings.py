from datetime import timedelta
from decimal import Decimal

from django.conf import settings
from django.core.management.base import BaseCommand, CommandError
from django.db import transaction
from django.utils import timezone

from marketplace.models import Category, Listing, Role, SellerProfile, User, grant_role


SELLERS = [
    {
        "phone": "+971501000001",
        "email": "layla@example.com",
        "name": "Layla Al Nuaimi",
        "location": "Al Barsha, Dubai",
        "rating_avg": "4.90",
        "rating_count": 184,
    },
    {
        "phone": "+971501000002",
        "email": "sara@example.com",
        "name": "Sara Mansour",
        "location": "Jumeirah, Dubai",
        "rating_avg": "5.00",
        "rating_count": 76,
    },
    {
        "phone": "+971501000003",
        "email": "omar@example.com",
        "name": "Omar Haddad",
        "location": "Al Majaz, Sharjah",
        "rating_avg": "4.80",
        "rating_count": 96,
    },
    {
        "phone": "+971501000004",
        "email": "khalid@example.com",
        "name": "Khalid Rahman",
        "location": "Al Reem, Abu Dhabi",
        "rating_avg": "4.70",
        "rating_count": 58,
    },
]

CATEGORIES = [
    ("Home & Living", Category.RiskLevel.LOW, False),
    ("Fashion", Category.RiskLevel.LOW, False),
    ("Collectibles", Category.RiskLevel.LOW, False),
    ("Devices", Category.RiskLevel.HIGH, False),
    ("Vehicles", Category.RiskLevel.HIGH, True),
    ("Services", Category.RiskLevel.LOW, False),
]

LISTINGS = [
    {
        "slug": "brass-lantern",
        "title": "Hand-cut brass lantern",
        "seller": "Layla Al Nuaimi",
        "category": "Home & Living",
        "price": "240.00",
        "location": "Al Barsha, Dubai",
        "description": "A hand-cut brass lantern with a soft, dappled light. The metal has a warm aged patina and the door opens for easy candle access. It is heavy enough to sit securely on a table and small enough to hang from a balcony hook.",
        "picture_url": "/media/listings/brass-lantern.jpg",
        "condition": Listing.Condition.USED,
        "condition_label": "Excellent — gently used",
        "note": "Hand-hammered brass with a warm aged patina. One of three made this season.",
        "glyph": "home",
        "tone": "gold",
        "badge": "Featured",
        "views": 428,
        "saved": 36,
        "negotiable": True,
        "delivery": "Pickup or local delivery in Dubai",
        "specs": [
            {"label": "Material", "value": "Solid brass"},
            {"label": "Height", "value": "32 cm"},
            {"label": "Weight", "value": "1.4 kg"},
            {"label": "Origin", "value": "Old Dubai market"},
        ],
        "includes": ["Original glass cup", "Unscented tea light", "Care card"],
        "age_hours": 2,
    },
    {
        "slug": "embroidered-linen-abaya",
        "title": "Embroidered linen abaya",
        "seller": "Sara Mansour",
        "category": "Fashion",
        "price": "620.00",
        "location": "Jumeirah, Dubai",
        "description": "A softly structured linen abaya in a warm sand tone. Tonal embroidery runs along the cuffs and front placket. It has been worn twice, dry-cleaned, and is ready for a new home.",
        "picture_url": "/media/listings/embroidered-linen-abaya.jpg",
        "condition": Listing.Condition.USED,
        "condition_label": "Like new",
        "note": "Softly structured linen abaya with tonal embroidery and a generous cut.",
        "glyph": "fashion",
        "tone": "clay",
        "badge": "Verified",
        "views": 312,
        "saved": 54,
        "negotiable": False,
        "delivery": "Pickup or courier across the UAE",
        "specs": [
            {"label": "Fabric", "value": "Washed linen"},
            {"label": "Size", "value": "M / loose fit"},
            {"label": "Length", "value": "138 cm"},
            {"label": "Care", "value": "Gentle dry clean"},
        ],
        "includes": ["Dust bag", "Spare button", "Alteration card"],
        "age_hours": 5,
    },
    {
        "slug": "vintage-cassette-deck",
        "title": "Vintage cassette deck",
        "seller": "Khalid Rahman",
        "category": "Collectibles",
        "price": "1150.00",
        "location": "Al Reem, Abu Dhabi",
        "description": "A working 1970s cassette deck with a warm, slightly rounded sound. The belts were replaced this year and the heads were cleaned. The wooden case has a few small marks that come with its age.",
        "picture_url": "/media/listings/vintage-cassette-deck.jpg",
        "condition": Listing.Condition.USED,
        "condition_label": "Good — serviced",
        "note": "A working 1970s deck with warm sound, original case, and a fresh belt.",
        "glyph": "collectible",
        "tone": "teal",
        "badge": "",
        "views": 208,
        "saved": 21,
        "negotiable": True,
        "delivery": "Pickup only, Abu Dhabi",
        "specs": [
            {"label": "Era", "value": "1978"},
            {"label": "Power", "value": "220V"},
            {"label": "Serviced", "value": "Belts replaced 2026"},
            {"label": "Case", "value": "Original walnut"},
        ],
        "includes": ["Original case", "Demo cassette", "Service receipt"],
        "age_hours": 24,
    },
    {
        "slug": "ceramic-tagine",
        "title": "Glazed ceramic tagine",
        "seller": "Layla Al Nuaimi",
        "category": "Home & Living",
        "price": "185.00",
        "location": "Mirdif, Dubai",
        "description": "A generous glazed tagine for slow dinners and shared tables. The deep teal glaze catches the light, and the lid sits evenly. There is a small glaze chip on the underside of the base that does not affect use.",
        "picture_url": "/media/listings/ceramic-tagine.jpg",
        "condition": Listing.Condition.USED,
        "condition_label": "Good — small chip",
        "note": "Deep teal glaze, generous size, and a lid that still fits perfectly.",
        "glyph": "home",
        "tone": "teal",
        "badge": "",
        "views": 167,
        "saved": 12,
        "negotiable": True,
        "delivery": "Pickup or local delivery in Dubai",
        "specs": [
            {"label": "Diameter", "value": "28 cm"},
            {"label": "Material", "value": "Glazed clay"},
            {"label": "Serves", "value": "4–6"},
            {"label": "Care", "value": "Hand wash"},
        ],
        "includes": ["Base", "Lid", "Felt protector"],
        "age_hours": 26,
    },
    {
        "slug": "mid-century-lamp",
        "title": "Mid-century desk lamp",
        "seller": "Omar Haddad",
        "category": "Home & Living",
        "price": "310.00",
        "location": "Al Majaz, Sharjah",
        "description": "A mid-century desk lamp with a warm brass arm and a weighted base. It was rewired last month with a new cloth cord and switch. The shade has a few faint age spots, shown clearly in the photos.",
        "picture_url": "/media/listings/mid-century-lamp.jpg",
        "condition": Listing.Condition.USED,
        "condition_label": "Very good — rewired",
        "note": "Warm brass arm, weighted base, and a rewired switch that feels solid.",
        "glyph": "home",
        "tone": "gold",
        "badge": "",
        "views": 244,
        "saved": 29,
        "negotiable": True,
        "delivery": "Pickup or courier in the UAE",
        "specs": [
            {"label": "Height", "value": "46 cm"},
            {"label": "Reach", "value": "38 cm"},
            {"label": "Cord", "value": "New cloth braid"},
            {"label": "Bulb", "value": "E27 LED included"},
        ],
        "includes": ["LED bulb", "Cloth cord", "Care note"],
        "age_hours": 48,
    },
    {
        "slug": "vintage-film-camera",
        "title": "Vintage film camera",
        "seller": "Khalid Rahman",
        "category": "Devices",
        "price": "740.00",
        "location": "Al Reem, Abu Dhabi",
        "description": "A compact 35mm film camera with a clean lens and a shutter tested at all speeds. The light seals were replaced and the viewfinder is bright. A fresh roll of film is included so you can start shooting.",
        "picture_url": "/media/listings/vintage-film-camera.jpg",
        "condition": Listing.Condition.USED,
        "condition_label": "Excellent — tested",
        "note": "Shutter tested at all speeds, clean lens, and a fresh roll of film.",
        "glyph": "device",
        "tone": "teal",
        "badge": "",
        "views": 356,
        "saved": 47,
        "negotiable": False,
        "delivery": "Insured courier across the UAE",
        "specs": [
            {"label": "Format", "value": "35mm"},
            {"label": "Lens", "value": "40mm f/1.8"},
            {"label": "Shutter", "value": "Tested 1s–1/500"},
            {"label": "Seals", "value": "Replaced 2026"},
        ],
        "includes": ["Strap", "Fresh film roll", "Battery"],
        "age_hours": 50,
    },
    {
        "slug": "handwoven-rug",
        "title": "Handwoven wool rug",
        "seller": "Layla Al Nuaimi",
        "category": "Home & Living",
        "price": "980.00",
        "location": "Jumeirah, Dubai",
        "description": "A handwoven wool rug in warm rust and cream. It has a low pile and a soft hand underfoot. The edges are intact and it has been professionally cleaned. Best for a living room or a quiet reading corner.",
        "picture_url": "/media/listings/handwoven-rug.jpg",
        "condition": Listing.Condition.USED,
        "condition_label": "Very good",
        "note": "Warm rust and cream, low pile, and a soft hand underfoot.",
        "glyph": "home",
        "tone": "clay",
        "badge": "Handmade",
        "views": 512,
        "saved": 68,
        "negotiable": True,
        "delivery": "Pickup preferred, delivery possible",
        "specs": [
            {"label": "Size", "value": "180 × 260 cm"},
            {"label": "Material", "value": "Wool"},
            {"label": "Pile", "value": "Low"},
            {"label": "Cleaned", "value": "Professional, 2026"},
        ],
        "includes": ["Rug", "Care guide"],
        "age_hours": 72,
    },
    {
        "slug": "silver-dallah",
        "title": "Silver-plated dallah",
        "seller": "Layla Al Nuaimi",
        "category": "Collectibles",
        "price": "460.00",
        "location": "Al Barsha, Dubai",
        "description": "A silver-plated dallah with fine engraving and a comfortable handle. It pours cleanly and sits flat. There is light tarnish in the recesses that can be polished or left for character.",
        "picture_url": "/media/listings/silver-dallah.jpg",
        "condition": Listing.Condition.USED,
        "condition_label": "Good — light tarnish",
        "note": "A ceremonial coffee pot with fine engraving and a comfortable handle.",
        "glyph": "collectible",
        "tone": "gold",
        "badge": "",
        "views": 198,
        "saved": 18,
        "negotiable": True,
        "delivery": "Pickup or local delivery in Dubai",
        "specs": [
            {"label": "Height", "value": "34 cm"},
            {"label": "Material", "value": "Silver plate"},
            {"label": "Capacity", "value": "900 ml"},
            {"label": "Origin", "value": "Saudi Arabia"},
        ],
        "includes": ["Dallah", "Polishing cloth"],
        "age_hours": 74,
    },
    {
        "slug": "kids-bicycle",
        "title": "Kids' city bicycle",
        "seller": "Omar Haddad",
        "category": "Vehicles",
        "price": "390.00",
        "location": "Mirdif, Dubai",
        "description": "A light kids' city bicycle for ages 6–9. The tyres and brake pads were replaced this spring, and the chain has been cleaned and oiled. A few paint scuffs are visible on the frame.",
        "picture_url": "/media/listings/kids-bicycle.jpg",
        "condition": Listing.Condition.USED,
        "condition_label": "Good — new tyres",
        "note": "Light frame, new tyres, and a bell that still makes everyone smile.",
        "glyph": "vehicle",
        "tone": "ruby",
        "badge": "",
        "views": 132,
        "saved": 9,
        "negotiable": True,
        "delivery": "Pickup only, Dubai",
        "specs": [
            {"label": "Wheel size", "value": "20 inch"},
            {"label": "Age", "value": "6–9 years"},
            {"label": "Brakes", "value": "V-brake, rear"},
            {"label": "Tyres", "value": "New 2026"},
        ],
        "includes": ["Bell", "Basket", "Bike lock"],
        "age_hours": 96,
    },
    {
        "slug": "oud-instrument",
        "title": "Beginner oud with case",
        "seller": "Khalid Rahman",
        "category": "Collectibles",
        "price": "850.00",
        "location": "Al Majaz, Sharjah",
        "description": "A beginner-friendly oud with a warm tone and a comfortable neck. The strings are fresh and the action is low enough for longer practice sessions. It comes with a padded case and a small tuner.",
        "picture_url": "/media/listings/oud-instrument.jpg",
        "condition": Listing.Condition.USED,
        "condition_label": "Excellent",
        "note": "Warm tone, comfortable neck, and a padded case for the road.",
        "glyph": "collectible",
        "tone": "clay",
        "badge": "",
        "views": 289,
        "saved": 33,
        "negotiable": False,
        "delivery": "Courier across the UAE",
        "specs": [
            {"label": "Body", "value": "Laminated rosewood"},
            {"label": "Strings", "value": "Fresh set"},
            {"label": "Scale", "value": "58.5 cm"},
            {"label": "Case", "value": "Padded gig bag"},
        ],
        "includes": ["Oud", "Gig bag", "Clip-on tuner"],
        "age_hours": 98,
    },
    {
        "slug": "linen-shirt",
        "title": "Oversized linen shirt",
        "seller": "Sara Mansour",
        "category": "Fashion",
        "price": "145.00",
        "location": "Jumeirah, Dubai",
        "description": "A relaxed cream linen shirt with mother-of-pearl buttons and a soft collar. It has been worn once and washed cold. The fit is intentionally oversized, with a slightly dropped shoulder.",
        "picture_url": "/media/listings/linen-shirt.jpg",
        "condition": Listing.Condition.USED,
        "condition_label": "Like new",
        "note": "A relaxed cream shirt with mother-of-pearl buttons and a soft collar.",
        "glyph": "fashion",
        "tone": "gold",
        "badge": "",
        "views": 176,
        "saved": 22,
        "negotiable": True,
        "delivery": "Courier across the UAE",
        "specs": [
            {"label": "Fabric", "value": "100% linen"},
            {"label": "Size", "value": "L / oversized"},
            {"label": "Fit", "value": "Relaxed"},
            {"label": "Care", "value": "Cold wash"},
        ],
        "includes": ["Shirt", "Spare button"],
        "age_hours": 120,
    },
    {
        "slug": "majlis-cushions",
        "title": "Set of four majlis cushions",
        "seller": "Layla Al Nuaimi",
        "category": "Home & Living",
        "price": "220.00",
        "location": "Al Barsha, Dubai",
        "description": "Four sturdy cotton cushion covers with a saffron stripe and hidden zips. The covers are removable and washable. Inserts are included and have been aired and spot-cleaned.",
        "picture_url": "/media/listings/majlis-cushions.jpg",
        "condition": Listing.Condition.USED,
        "condition_label": "Very good",
        "note": "Sturdy cotton covers with a saffron stripe and hidden zips.",
        "glyph": "home",
        "tone": "ruby",
        "badge": "Set of 4",
        "views": 143,
        "saved": 14,
        "negotiable": True,
        "delivery": "Pickup or local delivery in Dubai",
        "specs": [
            {"label": "Size", "value": "45 × 45 cm"},
            {"label": "Material", "value": "Cotton"},
            {"label": "Closure", "value": "Hidden zip"},
            {"label": "Includes", "value": "4 covers + inserts"},
        ],
        "includes": ["4 covers", "4 inserts", "Wash bag"],
        "age_hours": 144,
    },
]


class Command(BaseCommand):
    help = "Seed showcase marketplace listings without deleting existing data."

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
        with transaction.atomic():
            sellers = self._create_sellers(now)
            categories = self._create_categories()
            created, updated = self._create_listings(sellers, categories, now)

        self.stdout.write(
            self.style.SUCCESS(
                f"Seeded {len(sellers)} sellers, {len(categories)} categories, "
                f"{created} new listings, {updated} updated listings."
            )
        )

    def _create_sellers(self, now):
        sellers = {}
        for spec in SELLERS:
            user, _ = User.objects.get_or_create(phone=spec["phone"])
            user.user_email = spec["email"]
            user.user_name = spec["name"]
            user.location = spec["location"]
            user.is_verified = True
            user.phone_verified_at = user.phone_verified_at or now
            user.rating_avg = Decimal(spec["rating_avg"])
            user.rating_count = spec["rating_count"]
            if not user.has_usable_password():
                user.set_unusable_password()
            user.save()

            grant_role(user, Role.SELLER, reason="Seeded showcase seller")
            profile, _ = SellerProfile.objects.get_or_create(user=user)
            profile.status = SellerProfile.Status.ACTIVE
            profile.tier = SellerProfile.Tier.ESTABLISHED
            profile.active_listing_limit = SellerProfile.TIER_LIMITS[profile.tier]
            profile.id_verified = True
            profile.address_verified = True
            profile.payout_verified = True
            profile.save()
            sellers[user.user_name] = user
        return sellers

    def _create_categories(self):
        categories = {}
        for name, risk_level, requires_preapproval in CATEGORIES:
            category, _ = Category.objects.get_or_create(
                name=name,
                parent=None,
                defaults={
                    "risk_level": risk_level,
                    "requires_preapproval": requires_preapproval,
                },
            )
            category.risk_level = risk_level
            category.requires_preapproval = requires_preapproval
            category.save(update_fields=["risk_level", "requires_preapproval"])
            categories[name] = category
        return categories

    def _create_listings(self, sellers, categories, now):
        created = 0
        updated = 0
        for spec in LISTINGS:
            listed_at = now - timedelta(hours=spec["age_hours"])
            listing, was_created = Listing.objects.update_or_create(
                slug=spec["slug"],
                defaults={
                    "title": spec["title"],
                    "seller": sellers[spec["seller"]],
                    "category": categories[spec["category"]],
                    "price": Decimal(spec["price"]),
                    "location": spec["location"],
                    "description": spec["description"],
                    "picture_url": spec["picture_url"],
                    "condition": spec["condition"],
                    "condition_label": spec["condition_label"],
                    "note": spec["note"],
                    "glyph": spec["glyph"],
                    "tone": spec["tone"],
                    "badge": spec["badge"],
                    "views": spec["views"],
                    "saved": spec["saved"],
                    "negotiable": spec["negotiable"],
                    "delivery": spec["delivery"],
                    "specs": spec["specs"],
                    "includes": spec["includes"],
                    "status": Listing.Status.ACTIVE,
                    "moderation_status": Listing.ModerationStatus.AUTO_APPROVED,
                    "published_at": listed_at,
                    "expires_at": now + timedelta(days=30),
                },
            )
            Listing.objects.filter(pk=listing.pk).update(created_at=listed_at)
            if was_created:
                created += 1
            else:
                updated += 1
        return created, updated
