from django.db import migrations


CATEGORY_TRANSLATIONS = {
    "Home & Living": "المنزل والمعيشة",
    "Fashion": "الأزياء",
    "Collectibles": "التحف والمقتنيات",
    "Devices": "الأجهزة",
    "Vehicles": "المركبات",
    "Services": "الخدمات",
}

LISTING_TRANSLATIONS = {
    "Hand-cut brass lantern": (
        "فانوس نحاسي مقطوع يدوياً",
        "فانوس نحاسي مقطوع يدوياً بإضاءة ناعمة متقطعة. المعدن له لمسة عتيقة دافئة، والباب يفتح لتسهيل وضع الشمعة. إنه ثقيل ومستقر.",
    ),
    "Embroidered linen abaya": (
        "عباءة كتان مطرزة",
        "عباءة كتان خفيفة البنية بلون رملي دافئ. تطريز بنفس الدرجة يمتد على الأكمام والواجهة. ارتُديت مرتين فقط ونُظفت تنظيفاً جافاً.",
    ),
    "Vintage cassette deck": (
        "مسجل شرائط قديم",
        "مسجل شرائط من السبعينيات يعمل بصوت دافئ قريب من الاستدارة. استُبدلت السيور هذا العام ونُظفت الرؤوس. الخشب بحالة جيدة.",
    ),
    "Glazed ceramic tagine": (
        "طاجين خزفي مزجج",
        "طاجين واسع للطهي البطيء والطعام المشترك. الطلاء الأزرق الداكن يعكس الضوء، والغطاء يستقر بشكل متساوٍ. هناك علامة صغيرة غير مؤثرة.",
    ),
    "Mid-century desk lamp": (
        "مصباح مكتب من منتصف القرن",
        "مصباح مكتب من منتصف القرن بذراع نحاسي دافئ وقاعدة ثقيلة. أُعيد توصيله الشهر الماضي بسلك ومفتاح جديدين. الغطاء بحالة جيدة.",
    ),
    "Vintage film camera": (
        "كاميرا أفلام قديمة",
        "كاميرا أفلام مدمجة مقاس 35 مم بعدسة نظيفة وغالق مُختبر على كل السرعات. استُبدلت أختام الضوء ومنظار الرؤية واضح.",
    ),
    "Handwoven wool rug": (
        "سجادة صوف منسوجة يدوياً",
        "سجادة صوف منسوجة يدوياً بلون صدئ دافئ وكريمي. الوبر منخفض وملمسها ناعم تحت القدم. الأطراف سليمة ونُظفت تنظيفاً احترافياً.",
    ),
    "Silver-plated dallah": (
        "دلة فضية مطلية",
        "دلة مطلية بالفضة بنقوش دقيقة ومقبض مريح. تصب بسلاسة وتستقر بشكل مستقيم. هناك بهتان خفيف في التجاعيد.",
    ),
    "Kids' city bicycle": (
        "دراجة مدينة للأطفال",
        "دراجة مدينة خفيفة للأعمار من 6 إلى 9 سنوات. استُبدلت الإطارات وفرامل التوقف هذا الربيع، ونُظفت السلسلة وزُيت. هناك خدوش بسيطة.",
    ),
    "Beginner oud with case": (
        "عود مبتدئ مع حقيبة",
        "عود مناسب للمبتدئين بنغمة دافئة ورقبة مريحة. الأوتار جديدة والقياس منخفض بما يكفي لجلسات تمرين طويلة. يأتي مع حقيبة.",
    ),
    "Oversized linen shirt": (
        "قميص كتان واسع",
        "قميص كتان كريمي واسع بأزرار من اللؤلؤ وطوق ناعم. ارتُدي مرة واحدة وغُسل بالماء البارد. القصة مقصودة لتكون واسعة.",
    ),
    "Set of four majlis cushions": (
        "مجموعة أربع وسائد مجلس",
        "أربعة أغطية وسائد قطنية متينة بخط أصفر وسحابات مخفية. الأغطية قابلة للإزالة والغسل. الحشوات مشمولة وبحالة جيدة.",
    ),
    "Test Item 1": ("عنصر اختبار 1", "نص تجريبي"),
    "Test item 2": ("عنصر اختبار 2", "نص تجريبي"),
}


def seed_translations(apps, schema_editor):
    Category = apps.get_model("marketplace", "Category")
    Listing = apps.get_model("marketplace", "Listing")

    for name, name_ar in CATEGORY_TRANSLATIONS.items():
        Category.objects.filter(name=name).update(name_ar=name_ar)

    for title, (title_ar, description_ar) in LISTING_TRANSLATIONS.items():
        Listing.objects.filter(title=title).update(
            title_ar=title_ar,
            description_ar=description_ar,
        )


class Migration(migrations.Migration):
    dependencies = [
        ("marketplace", "0016_backfill_translated_fields"),
    ]

    operations = [
        migrations.RunPython(seed_translations, migrations.RunPython.noop),
    ]
