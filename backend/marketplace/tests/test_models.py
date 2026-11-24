from django.test import TestCase

from marketplace.models import User


class ModelMetadataTests(TestCase):
    def test_user_table_name(self):
        self.assertEqual(User._meta.db_table, "users")
