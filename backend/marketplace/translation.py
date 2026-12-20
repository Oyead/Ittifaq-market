from modeltranslation.translator import TranslationOptions, register

from marketplace.models.category import Category
from marketplace.models.listing import Listing


@register(Category)
class CategoryTranslationOptions(TranslationOptions):
    fields = ("name",)


@register(Listing)
class ListingTranslationOptions(TranslationOptions):
    fields = ("title", "description")
