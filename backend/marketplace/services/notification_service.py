from marketplace.models import Notification


def notify(
    recipient,
    *,
    kind,
    title,
    body="",
    href="",
    actor=None,
    metadata=None,
):
    """Create a notification unless the recipient is the person who acted."""
    if recipient is None:
        return None
    if actor is not None and getattr(actor, "pk", None) == getattr(recipient, "pk", None):
        return None
    return Notification.objects.create(
        recipient=recipient,
        actor=actor,
        kind=kind,
        title=title,
        body=body,
        href=href,
        metadata=metadata or {},
    )


def message_notification(inquiry):
    sender = inquiry.sender
    listing = inquiry.listing
    return notify(
        inquiry.recipient,
        kind=Notification.Kind.MESSAGE,
        title=f"New message from {sender.user_name if sender else 'a buyer'}",
        body=inquiry.message,
        href=f"/messages/{listing.listing_id}-{sender.pk}" if sender else "/messages",
        actor=sender,
        metadata={
            "inquiry_id": inquiry.inquiry_id,
            "listing_id": listing.listing_id,
        },
    )


def order_notification(
    order,
    *,
    title,
    body,
    recipient,
    actor=None,
    event=None,
    metadata=None,
):
    payload = {"order_id": order.order_id, "status": order.status}
    if event:
        payload["event"] = event
    if metadata:
        payload.update(metadata)
    return notify(
        recipient,
        kind=Notification.Kind.ORDER,
        title=title,
        body=body,
        href=f"/orders/{order.order_id}",
        actor=actor,
        metadata=payload,
    )


def review_notification(review, *, recipient, actor, title, body):
    return notify(
        recipient,
        kind=Notification.Kind.REVIEW,
        title=title,
        body=body,
        href=f"/listing/{review.listing.slug}",
        actor=actor,
        metadata={"review_id": review.review_id, "order_id": review.order_id},
    )
