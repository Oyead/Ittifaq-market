from django.db import models


class Category(models.Model):
    class RiskLevel(models.TextChoices):
        LOW = "low", "Low"
        STANDARD = "standard", "Standard"
        HIGH = "high", "High"
        RESTRICTED = "restricted", "Restricted"

    id = models.BigAutoField(primary_key=True)
    name = models.TextField()
    parent = models.ForeignKey(
        "self",
        db_column="parent_id",
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="children",
        db_index=False,
    )
    risk_level = models.CharField(
        max_length=16, choices=RiskLevel.choices, default=RiskLevel.LOW
    )
    requires_preapproval = models.BooleanField(default=False)

    class Meta:
        db_table = "categories"
        constraints = [
            models.UniqueConstraint(
                fields=["name", "parent"],
                name="categories_name_parent_unique",
            )
        ]
        indexes = [models.Index(fields=["parent"], name="idx_categories_parent_id")]
