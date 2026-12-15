from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("marketplace", "0012_storedimage_listingimage"),
    ]

    operations = [
        migrations.AddField(
            model_name="storedimage",
            name="status",
            field=models.CharField(
                choices=[("pending", "Pending"), ("ready", "Ready")],
                default="ready",
                max_length=10,
            ),
        ),
        migrations.AlterField(
            model_name="storedimage",
            name="size_bytes",
            field=models.PositiveBigIntegerField(blank=True, null=True),
        ),
    ]
