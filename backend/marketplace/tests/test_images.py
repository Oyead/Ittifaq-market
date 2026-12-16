from io import BytesIO
from unittest.mock import patch

from django.core.files.uploadedfile import SimpleUploadedFile
from django.urls import reverse
from django.utils import timezone
from PIL import Image
from rest_framework import status
from rest_framework.test import APITestCase

from marketplace.models import Category, Listing, ListingImage, StoredImage, User
from marketplace.services.image_service import store_image


class ImageStorageTests(APITestCase):
    def setUp(self):
        self.user = User.objects.create_user(
            phone="+201001000123", user_name="Image Seller"
        )
        self.user.phone_verified_at = timezone.now()
        self.user.save(update_fields=["phone_verified_at"])
        self.category = Category.objects.create(name="Home")

    def make_stored_image(self, mime_type="image/png"):
        return StoredImage.objects.create(
            object_key=f"listings/{self.user.pk}/test-{StoredImage.objects.count() + 1}.png",
            mime_type=mime_type,
            size_bytes=64,
            width=2,
            height=2,
            uploader=self.user,
        )

    @patch("marketplace.services.image_service._client")
    def test_store_image_uploads_to_r2_and_creates_database_row(self, mock_client):
        buffer = BytesIO()
        Image.new("RGB", (2, 3)).save(buffer, format="PNG")
        upload = SimpleUploadedFile(
            "tiny.png", buffer.getvalue(), content_type="image/png"
        )

        image = store_image(upload, uploader=self.user)

        self.assertTrue(image.object_key.startswith(f"listings/{self.user.pk}/"))
        self.assertEqual(image.mime_type, "image/png")
        self.assertEqual(image.width, 2)
        self.assertEqual(image.height, 3)
        self.assertEqual(image.uploader_id, self.user.pk)
        mock_client.return_value.put_object.assert_called_once()

    @patch("marketplace.services.image_service._client")
    def test_store_image_rejects_mismatched_content_type(self, mock_client):
        buffer = BytesIO()
        Image.new("RGB", (2, 2)).save(buffer, format="PNG")
        upload = SimpleUploadedFile(
            "tiny.jpg", buffer.getvalue(), content_type="image/jpeg"
        )

        with self.assertRaises(Exception):
            store_image(upload, uploader=self.user)

        mock_client.return_value.put_object.assert_not_called()

    @patch("marketplace.api.image_views.store_image")
    def test_upload_endpoint_returns_proxy_url(self, mock_store):
        image = self.make_stored_image()
        mock_store.return_value = image
        self.client.force_authenticate(self.user)

        response = self.client.post(
            reverse("image-upload"),
            {
                "file": SimpleUploadedFile(
                    "tiny.png", b"image-bytes", content_type="image/png"
                )
            },
            format="multipart",
        )

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(response.data["url"], f"/api/v1/images/{image.pk}/")
        self.assertEqual(response.data["mimeType"], "image/png")

    @patch(
        "marketplace.api.image_views.get_object",
        return_value={"Body": b"image-bytes", "ContentType": "image/png"},
    )
    def test_detail_endpoint_streams_stored_object(self, mock_get_object):
        image = self.make_stored_image()

        response = self.client.get(reverse("image-detail", args=[image.pk]))

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response["Content-Type"], "image/png")
        self.assertEqual(response.content, b"image-bytes")
        mock_get_object.assert_called_once_with(image.object_key)

    def test_listing_create_links_uploaded_image(self):
        image = self.make_stored_image()
        url = f"/api/v1/images/{image.pk}/"
        self.client.force_authenticate(self.user)

        response = self.client.post(
            reverse("listing-list"),
            {
                "title": "Brass lantern",
                "price": "120.00",
                "category": self.category.pk,
                "status": "active",
                "images": [url],
            },
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        listing = Listing.objects.get(title="Brass lantern")
        self.assertEqual(listing.images, [url])
        self.assertEqual(listing.picture_url, url)
        self.assertTrue(
            ListingImage.objects.filter(listing=listing, image=image).exists()
        )

    def test_listing_create_rejects_data_url(self):
        self.client.force_authenticate(self.user)

        response = self.client.post(
            reverse("listing-list"),
            {
                "title": "Brass lantern",
                "price": "120.00",
                "category": self.category.pk,
                "status": "active",
                "images": ["data:image/png;base64,AAAA"],
            },
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    @patch("marketplace.services.image_service.delete_object")
    def test_listing_update_deletes_removed_image(self, mock_delete_object):
        image = self.make_stored_image()
        url = f"/api/v1/images/{image.pk}/"
        self.client.force_authenticate(self.user)
        created = self.client.post(
            reverse("listing-list"),
            {
                "title": "Brass lantern",
                "price": "120.00",
                "category": self.category.pk,
                "status": "active",
                "images": [url],
            },
            format="json",
        )
        self.assertEqual(created.status_code, status.HTTP_201_CREATED)

        listing = Listing.objects.get(title="Brass lantern")
        response = self.client.patch(
            reverse("listing-detail", args=[listing.pk]),
            {"images": []},
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertFalse(StoredImage.objects.filter(pk=image.pk).exists())
        mock_delete_object.assert_called_once_with(image.object_key)
