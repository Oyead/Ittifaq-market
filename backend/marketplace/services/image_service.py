import logging
import re
import uuid
from io import BytesIO

import boto3
from botocore.config import Config
from botocore.exceptions import BotoCoreError, ClientError
from django.conf import settings
from django.db import transaction
from PIL import Image, UnidentifiedImageError

from marketplace.models import ListingImage, StoredImage

logger = logging.getLogger(__name__)

ALLOWED_EXTENSIONS = {
    "image/jpeg": "jpg",
    "image/png": "png",
    "image/webp": "webp",
}
PIL_FORMATS = {
    "JPEG": "image/jpeg",
    "PNG": "image/png",
    "WEBP": "image/webp",
}
IMAGE_ID_PATTERN = re.compile(
    r"(?:^|/)api/v1/images/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})/?$",
    re.IGNORECASE,
)
BARE_ID_PATTERN = re.compile(
    r"^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$",
    re.IGNORECASE,
)


class ImageValidationError(Exception):
    pass


class R2ConfigurationError(Exception):
    pass


class R2Error(Exception):
    pass


def _client():
    required = {
        "R2_ENDPOINT": settings.R2_ENDPOINT,
        "R2_ACCESS_KEY_ID": settings.R2_ACCESS_KEY_ID,
        "R2_SECRET_ACCESS_KEY": settings.R2_SECRET_ACCESS_KEY,
        "R2_BUCKET": settings.R2_BUCKET,
    }
    missing = [name for name, value in required.items() if not value]
    if missing:
        raise R2ConfigurationError(
            "Missing R2 configuration: " + ", ".join(missing)
        )
    return boto3.client(
        "s3",
        endpoint_url=settings.R2_ENDPOINT,
        aws_access_key_id=settings.R2_ACCESS_KEY_ID,
        aws_secret_access_key=settings.R2_SECRET_ACCESS_KEY,
        region_name="auto",
        config=Config(
            signature_version="s3v4",
            connect_timeout=5,
            read_timeout=20,
            retries={"total_max_attempts": 1, "mode": "standard"},
            request_checksum_calculation="when_required",
            response_checksum_validation="when_required",
        ),
    )


def image_url(image: StoredImage) -> str:
    # Canonical app URL keeps ID-based delete/normalize working.
    return f"/api/v1/images/{image.pk}/"


def public_image_url(image: StoredImage) -> str:
    if settings.R2_PUBLIC_URL:
        return f"{settings.R2_PUBLIC_URL}/{image.object_key}"
    return image_url(image)


def serialize_image(image: StoredImage) -> dict:
    return {
        "id": str(image.pk),
        "url": image_url(image),
        "publicUrl": public_image_url(image),
        "objectKey": image.object_key,
        "mimeType": image.mime_type,
        "sizeBytes": image.size_bytes,
        "width": image.width,
        "height": image.height,
        "status": image.status,
    }


def image_id_from_url(value: str) -> uuid.UUID | None:
    if not isinstance(value, str):
        return None
    match = IMAGE_ID_PATTERN.search(value)
    if match:
        return uuid.UUID(match.group(1))
    match = BARE_ID_PATTERN.fullmatch(value.strip())
    if match:
        return uuid.UUID(match.group(0))
    return None


def normalize_image_urls(values) -> list[str]:
    if not isinstance(values, list):
        raise ImageValidationError("Images must be a list.")
    normalized: list[str] = []
    seen: set[uuid.UUID] = set()
    for value in values:
        image_id = image_id_from_url(value)
        if image_id is None:
            raise ImageValidationError("Each photo must be uploaded first.")
        if image_id in seen:
            continue
        image = StoredImage.objects.filter(pk=image_id).first()
        if image is None:
            raise ImageValidationError("One or more photos could not be found.")
        if image.status != StoredImage.Status.READY:
            raise ImageValidationError("One or more photos are not finished uploading.")
        seen.add(image_id)
        normalized.append(image_url(image))
    return normalized


def _build_object_key(content_type: str, uploader=None, prefix: str = "listings") -> str:
    ext = ALLOWED_EXTENSIONS.get(content_type)
    if not ext:
        raise ImageValidationError("Only JPG, PNG, and WebP images are accepted.")
    safe_prefix = re.sub(r"[^a-zA-Z0-9_-]", "-", prefix).strip("-") or "images"
    owner = str(uploader.pk) if uploader is not None and uploader.pk else "anonymous"
    return f"{safe_prefix}/{owner}/{uuid.uuid4()}.{ext}"


def presign_upload(content_type: str, uploader=None, prefix: str = "listings") -> dict:
    content_type = (content_type or "").lower()
    if content_type not in ALLOWED_EXTENSIONS:
        raise ImageValidationError("Only JPG, PNG, and WebP images are accepted.")

    key = _build_object_key(content_type, uploader=uploader, prefix=prefix)
    image = StoredImage.objects.create(
        object_key=key,
        mime_type=content_type,
        size_bytes=None,
        status=StoredImage.Status.PENDING,
        uploader=uploader if uploader is not None and uploader.pk else None,
    )

    client = _client()
    try:
        upload_url = client.generate_presigned_url(
            "put_object",
            Params={
                "Bucket": settings.R2_BUCKET,
                "Key": key,
                "ContentType": content_type,
            },
            ExpiresIn=settings.R2_PRESIGN_TTL_SECONDS,
        )
    except (BotoCoreError, ClientError) as exc:
        image.delete()
        logger.exception("R2 presign failed for key %s", key)
        raise R2Error("Could not create an upload URL.") from exc

    return {"image": image, "uploadUrl": upload_url}


def confirm_upload(image: StoredImage) -> StoredImage:
    if image.status == StoredImage.Status.READY and image.size_bytes is not None:
        return image

    client = _client()
    try:
        head = client.head_object(Bucket=settings.R2_BUCKET, Key=image.object_key)
    except ClientError as exc:
        code = str(exc.response.get("Error", {}).get("Code", ""))
        if code in {"404", "NoSuchKey", "NotFound"}:
            raise ImageValidationError("Upload not found in storage.") from exc
        logger.exception("R2 head failed for key %s", image.object_key)
        raise R2Error("Could not verify the upload.") from exc
    except BotoCoreError as exc:
        logger.exception("R2 head failed for key %s", image.object_key)
        raise R2Error("Could not verify the upload.") from exc

    size = int(head.get("ContentLength") or 0)
    content_type = (head.get("ContentType") or "").lower()
    if content_type in {"", "binary/octet-stream", "application/octet-stream"}:
        content_type = (image.mime_type or "").lower()
    if content_type not in ALLOWED_EXTENSIONS:
        try:
            client.delete_object(Bucket=settings.R2_BUCKET, Key=image.object_key)
        except (BotoCoreError, ClientError):
            logger.exception("R2 cleanup failed for key %s", image.object_key)
        image.delete()
        raise ImageValidationError("Unsupported uploaded file type.")

    if size <= 0:
        raise ImageValidationError("The uploaded file is empty.")
    if size > settings.R2_MAX_UPLOAD_BYTES:
        try:
            client.delete_object(Bucket=settings.R2_BUCKET, Key=image.object_key)
        except (BotoCoreError, ClientError):
            logger.exception("R2 cleanup failed for key %s", image.object_key)
        image.delete()
        raise ImageValidationError("Each image must be 8 MB or smaller.")

    image.size_bytes = size
    image.status = StoredImage.Status.READY
    image.save(update_fields=["size_bytes", "status"])
    return image


def store_image(upload, uploader=None, prefix: str = "listings") -> StoredImage:
    content_type = (getattr(upload, "content_type", "") or "").lower()
    if content_type not in ALLOWED_EXTENSIONS:
        raise ImageValidationError("Only JPG, PNG, and WebP images are accepted.")

    declared_size = getattr(upload, "size", 0) or 0
    if declared_size > settings.R2_MAX_UPLOAD_BYTES:
        raise ImageValidationError("Each image must be 8 MB or smaller.")

    data = b"".join(upload.chunks())
    if len(data) > settings.R2_MAX_UPLOAD_BYTES:
        raise ImageValidationError("Each image must be 8 MB or smaller.")
    if not data:
        raise ImageValidationError("The image is empty.")

    try:
        with Image.open(BytesIO(data)) as opened:
            detected_type = PIL_FORMATS.get(opened.format)
            width, height = opened.size
            opened.verify()
    except (UnidentifiedImageError, OSError, ValueError):
        raise ImageValidationError("The file is not a valid image.") from None

    if detected_type != content_type:
        raise ImageValidationError("The image type does not match its contents.")

    key = _build_object_key(content_type, uploader=uploader, prefix=prefix)

    client = _client()
    try:
        client.put_object(
            Bucket=settings.R2_BUCKET,
            Key=key,
            Body=data,
            ContentType=content_type,
            CacheControl="public, max-age=31536000, immutable",
        )
    except (BotoCoreError, ClientError) as exc:
        logger.exception("R2 upload failed for key %s", key)
        raise R2Error("Could not store the image.") from exc

    try:
        return StoredImage.objects.create(
            object_key=key,
            mime_type=content_type,
            size_bytes=len(data),
            width=width,
            height=height,
            status=StoredImage.Status.READY,
            uploader=uploader if uploader is not None and uploader.pk else None,
        )
    except Exception:
        try:
            client.delete_object(Bucket=settings.R2_BUCKET, Key=key)
        except (BotoCoreError, ClientError):
            logger.exception("R2 cleanup failed for key %s", key)
        raise


def get_object(object_key: str) -> dict:
    client = _client()
    try:
        response = client.get_object(Bucket=settings.R2_BUCKET, Key=object_key)
        return {
            "Body": response["Body"].read(),
            "ContentType": response.get("ContentType", "application/octet-stream"),
        }
    except (BotoCoreError, ClientError) as exc:
        logger.exception("R2 read failed for key %s", object_key)
        raise R2Error("Could not read the image.") from exc


def delete_object(object_key: str) -> None:
    client = _client()
    try:
        client.delete_object(Bucket=settings.R2_BUCKET, Key=object_key)
    except (BotoCoreError, ClientError) as exc:
        logger.exception("R2 delete failed for key %s", object_key)
        raise R2Error("Could not delete the image.") from exc


def delete_image(image: StoredImage) -> None:
    object_key = image.object_key
    image.delete()
    try:
        delete_object(object_key)
    except R2Error:
        logger.warning("StoredImage %s removed but R2 object cleanup failed", image.pk)


def sync_listing_images(listing, urls: list[str]) -> None:
    normalized = normalize_image_urls(urls)
    image_ids = [image_id_from_url(url) for url in normalized]
    previous_ids = set(listing.listing_images.values_list("image_id", flat=True))

    with transaction.atomic():
        listing.listing_images.exclude(image_id__in=image_ids).delete()
        for position, image_id in enumerate(image_ids):
            link, _ = ListingImage.objects.get_or_create(
                listing=listing,
                image_id=image_id,
                defaults={"position": position},
            )
            if link.position != position:
                link.position = position
                link.save(update_fields=["position"])
        listing.images = normalized
        listing.picture_url = normalized[0] if normalized else listing.picture_url
        listing.save(update_fields=["images", "picture_url", "updated_at"])

    for image_id in previous_ids - set(image_ids):
        if ListingImage.objects.filter(image_id=image_id).exists():
            continue
        orphan = StoredImage.objects.filter(pk=image_id).first()
        if orphan is not None:
            try:
                delete_image(orphan)
            except R2Error:
                logger.warning("Orphan image %s could not be deleted", image_id)
