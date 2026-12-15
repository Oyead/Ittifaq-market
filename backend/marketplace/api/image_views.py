import json

from django.http import HttpResponse
from django.shortcuts import get_object_or_404
from rest_framework import status
from rest_framework.exceptions import ValidationError
from rest_framework.parsers import FormParser, MultiPartParser
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from marketplace.models import Role, StoredImage
from marketplace.services.image_service import (
    ImageValidationError,
    R2ConfigurationError,
    R2Error,
    confirm_upload,
    delete_image,
    get_object,
    presign_upload,
    serialize_image,
    store_image,
)

STAFF_ROLES = {
    Role.MODERATOR,
    Role.ADMIN,
    Role.SUPERADMIN,
    Role.SUPPORT,
    Role.FINANCE,
}


class ImageUploadView(APIView):
    parser_classes = [MultiPartParser, FormParser]
    permission_classes = [IsAuthenticated]
    throttle_scope = "listing_write"

    def post(self, request):
        upload = request.FILES.get("file") or request.FILES.get("image")
        if upload is None:
            raise ValidationError({"file": "This field is required."})
        try:
            image = store_image(upload, uploader=request.user)
        except ImageValidationError as exc:
            raise ValidationError({"file": str(exc)}) from exc
        except R2ConfigurationError:
            return Response(
                {"detail": "Image storage is not configured."},
                status=status.HTTP_503_SERVICE_UNAVAILABLE,
            )
        except R2Error:
            return Response(
                {"detail": "Could not store the image."},
                status=status.HTTP_503_SERVICE_UNAVAILABLE,
            )
        return Response(serialize_image(image), status=status.HTTP_201_CREATED)


class ImagePresignView(APIView):
    permission_classes = [IsAuthenticated]
    throttle_scope = "listing_write"

    def post(self, request):
        content_type = request.data.get("contentType") or request.data.get("content_type")
        if not content_type:
            return Response(
                {"detail": "contentType is required."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        try:
            result = presign_upload(content_type, uploader=request.user)
        except ImageValidationError as exc:
            return Response({"detail": str(exc)}, status=status.HTTP_400_BAD_REQUEST)
        except R2ConfigurationError:
            return Response(
                {"detail": "Image storage is not configured."},
                status=status.HTTP_503_SERVICE_UNAVAILABLE,
            )
        except R2Error:
            return Response(
                {"detail": "Could not create an upload URL."},
                status=status.HTTP_503_SERVICE_UNAVAILABLE,
            )

        image = result["image"]
        return Response(
            {
                "id": str(image.pk),
                "uploadUrl": result["uploadUrl"],
                "objectKey": image.object_key,
                "url": serialize_image(image)["url"],
            },
            status=status.HTTP_201_CREATED,
        )


class ImageConfirmView(APIView):
    permission_classes = [IsAuthenticated]
    throttle_scope = "listing_write"

    def post(self, request, image_id):
        image = get_object_or_404(StoredImage, pk=image_id)
        is_staff = bool(request.user.roles & STAFF_ROLES)
        if image.uploader_id != request.user.pk and not is_staff:
            return Response(
                {"detail": "You cannot confirm this image."},
                status=status.HTTP_403_FORBIDDEN,
            )
        try:
            image = confirm_upload(image)
        except ImageValidationError as exc:
            return Response({"detail": str(exc)}, status=status.HTTP_400_BAD_REQUEST)
        except R2ConfigurationError:
            return Response(
                {"detail": "Image storage is not configured."},
                status=status.HTTP_503_SERVICE_UNAVAILABLE,
            )
        except R2Error:
            return Response(
                {"detail": "Could not verify the upload."},
                status=status.HTTP_503_SERVICE_UNAVAILABLE,
            )
        return Response(serialize_image(image))


class ImageDetailView(APIView):
    permission_classes = [AllowAny]
    throttle_scope = "public_read"

    def get(self, request, image_id):
        image = get_object_or_404(StoredImage, pk=image_id)
        try:
            stored = get_object(image.object_key)
        except R2ConfigurationError:
            return Response(
                {"detail": "Image storage is not configured."},
                status=status.HTTP_503_SERVICE_UNAVAILABLE,
            )
        except R2Error:
            return Response(
                {"detail": "Could not read the image."},
                status=status.HTTP_503_SERVICE_UNAVAILABLE,
            )
        return HttpResponse(
            stored["Body"],
            content_type=image.mime_type,
            headers={"Cache-Control": "public, max-age=31536000, immutable"},
        )


class ImageDeleteView(APIView):
    permission_classes = [IsAuthenticated]
    throttle_scope = "listing_write"

    def delete(self, request, image_id):
        image = get_object_or_404(StoredImage, pk=image_id)
        is_staff = bool(request.user.roles & STAFF_ROLES)
        if image.uploader_id != request.user.pk and not is_staff:
            return Response(
                {"detail": "You cannot delete this image."},
                status=status.HTTP_403_FORBIDDEN,
            )
        try:
            delete_image(image)
        except R2ConfigurationError:
            return Response(
                {"detail": "Image storage is not configured."},
                status=status.HTTP_503_SERVICE_UNAVAILABLE,
            )
        except R2Error:
            return Response(
                {"detail": "Could not delete the image."},
                status=status.HTTP_503_SERVICE_UNAVAILABLE,
            )
        return Response(status=status.HTTP_204_NO_CONTENT)
