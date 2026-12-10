from django.db import transaction
from django.utils import timezone

from marketplace.models import AuditEvent, Listing, Order, Payment
from marketplace.services.notification_service import order_notification
from marketplace.services.trust_service import maybe_promote_seller


class OrderTransitionError(Exception):
    """Raised when an order cannot make the requested transition."""


ALLOWED_TRANSITIONS = {
    Order.Status.PENDING: {Order.Status.PAID, Order.Status.CANCELLED},
    Order.Status.PAID: {
        Order.Status.FULFILLED,
        Order.Status.CANCELLED,
        Order.Status.REFUNDED,
    },
    Order.Status.FULFILLED: {Order.Status.COMPLETED},
    Order.Status.COMPLETED: set(),
    Order.Status.CANCELLED: set(),
    Order.Status.REFUNDED: set(),
}


def _audit(order, *, actor, action, metadata=None):
    AuditEvent.objects.create(
        actor=actor,
        action=action,
        target_type="order",
        target_id=str(order.order_id),
        metadata=metadata or {},
    )


@transaction.atomic
def create_order(
    *,
    buyer,
    listing_id,
    location="",
    fulfillment_method=None,
):
    listing = Listing.objects.select_for_update().get(pk=listing_id)
    if listing.status != Listing.Status.ACTIVE:
        raise OrderTransitionError("Listing is not available")
    if listing.seller_id == buyer.pk:
        raise OrderTransitionError("You cannot buy your own listing")

    order = Order.objects.create(
        listing=listing,
        price=listing.price,
        seller=listing.seller,
        buyer=buyer,
        status=Order.Status.PENDING,
        location=location or "",
        fulfillment_method=fulfillment_method,
    )
    _audit(
        order,
        actor=buyer,
        action="order.created",
        metadata={"status": order.status, "listing_id": listing.listing_id},
    )
    order_notification(
        order,
        title="New order",
        body=f"{buyer.user_name} ordered {listing.title}.",
        recipient=order.seller,
        actor=buyer,
        event="order.created",
    )
    return order


def _transition_notifications(order, *, previous_status, actor, event):
    listing_title = order.listing.title
    metadata = {
        "event": event,
        "from_status": previous_status,
        "to_status": order.status,
    }

    if order.status == Order.Status.PAID:
        order_notification(
            order,
            title="Payment confirmed",
            body=f"Payment for {listing_title} was confirmed.",
            recipient=order.buyer,
            actor=actor,
            event=event,
            metadata=metadata,
        )
        order_notification(
            order,
            title="Order paid",
            body=f"{listing_title} was paid and is ready to fulfill.",
            recipient=order.seller,
            actor=actor,
            event=event,
            metadata=metadata,
        )
        return

    if order.status == Order.Status.CANCELLED:
        if actor is not None and actor.pk == order.buyer_id:
            body = f"{listing_title} was cancelled by the buyer."
        elif actor is not None and actor.pk == order.seller_id:
            body = f"{listing_title} was cancelled by the seller."
        else:
            body = f"{listing_title} was cancelled."
        title = "Order cancelled"
    elif order.status == Order.Status.FULFILLED:
        title = "Your order is on the way"
        body = f"{listing_title} has been fulfilled by the seller."
    elif order.status == Order.Status.COMPLETED:
        title = "Order completed"
        body = f"{listing_title} was completed by the buyer."
    elif order.status == Order.Status.REFUNDED:
        title = "Order refunded"
        body = f"{listing_title} was refunded."
    else:
        return

    for recipient in (order.buyer, order.seller):
        order_notification(
            order,
            title=title,
            body=body,
            recipient=recipient,
            actor=actor,
            event=event,
            metadata=metadata,
        )


@transaction.atomic
def transition_order(order, to_status, *, actor=None, reason=""):
    order = (
        Order.objects.select_for_update()
        .select_related("listing", "seller", "buyer")
        .get(pk=order.pk)
    )
    previous_status = order.status
    if previous_status == to_status:
        return order
    if to_status not in ALLOWED_TRANSITIONS.get(previous_status, set()):
        raise OrderTransitionError(
            f"Order cannot transition from {previous_status} to {to_status}"
        )

    now = timezone.now()
    order.status = to_status
    update_fields = ["status", "updated_at"]
    if to_status == Order.Status.CANCELLED:
        order.cancelled_at = now
        update_fields.append("cancelled_at")
    if to_status == Order.Status.COMPLETED:
        order.completed_at = now
        update_fields.append("completed_at")
    order.save(update_fields=update_fields)

    event = f"order.{to_status}"
    _audit(
        order,
        actor=actor,
        action=event,
        metadata={
            "from_status": previous_status,
            "to_status": to_status,
            "reason": reason,
        },
    )
    _transition_notifications(
        order,
        previous_status=previous_status,
        actor=actor,
        event=event,
    )

    if to_status in (Order.Status.FULFILLED, Order.Status.COMPLETED):
        maybe_promote_seller(order.seller)
    return order


@transaction.atomic
def apply_payment_result(
    *,
    order_id,
    payment_id,
    result,
    provider_ref=None,
    actor=None,
):
    order = (
        Order.objects.select_for_update()
        .select_related("listing", "seller", "buyer")
        .get(pk=order_id)
    )
    payment = Payment.objects.select_for_update().get(pk=payment_id, order=order)

    if result == "success":
        if payment.status != Payment.Status.CAPTURED:
            payment.status = Payment.Status.CAPTURED
            payment.provider_ref = (
                provider_ref
                or payment.provider_ref
                or f"mock-paid-{order.order_id}"
            )
            payment.save(update_fields=["status", "provider_ref", "updated_at"])
            _audit(
                order,
                actor=actor,
                action="payment.captured",
                metadata={"payment_id": payment.pk, "status": payment.status},
            )
        if order.status == Order.Status.PENDING:
            order = transition_order(
                order, Order.Status.PAID, actor=actor, reason="payment.succeeded"
            )
    else:
        if payment.status in (Payment.Status.CAPTURED, Payment.Status.REFUNDED):
            return order, payment
        if payment.status != Payment.Status.FAILED:
            payment.status = Payment.Status.FAILED
            payment.provider_ref = (
                provider_ref
                or payment.provider_ref
                or f"mock-failed-{order.order_id}"
            )
            payment.save(update_fields=["status", "provider_ref", "updated_at"])
            _audit(
                order,
                actor=actor,
                action="payment.failed",
                metadata={"payment_id": payment.pk, "status": payment.status},
            )
            if order.status == Order.Status.PENDING:
                order_notification(
                    order,
                    title="Payment failed",
                    body=(
                        f"We couldn’t confirm payment for {order.listing.title}. "
                        "Please try again."
                    ),
                    recipient=order.buyer,
                    actor=actor,
                    event="payment.failed",
                    metadata={
                        "event": "payment.failed",
                        "payment_id": payment.pk,
                        "payment_status": payment.status,
                        "from_status": order.status,
                        "to_status": order.status,
                    },
                )
    return order, payment
