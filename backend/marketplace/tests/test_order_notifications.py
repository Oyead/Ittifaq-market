from django.urls import reverse
from django.utils import timezone
from rest_framework import status
from rest_framework.test import APITestCase

from marketplace.models import (
    AuditEvent,
    Category,
    Listing,
    Notification,
    Order,
    Payment,
    Role,
    User,
    grant_role,
)


def make_user(phone, name):
    user = User.objects.create_user(phone=phone, user_name=name)
    user.phone_verified_at = timezone.now()
    user.save(update_fields=["phone_verified_at"])
    return user


class OrderNotificationTests(APITestCase):
    def setUp(self):
        self.category = Category.objects.create(name="Home")
        self.seller = make_user("+201001000401", "Seller")
        self.buyer = make_user("+201001000402", "Buyer")
        self.finance = make_user("+201001000403", "Finance")
        grant_role(self.finance, Role.FINANCE)
        self.other = make_user("+201001000404", "Other")
        self.listing = Listing.objects.create(
            title="Brass lantern",
            slug="brass-lantern",
            price="120.00",
            category=self.category,
            seller=self.seller,
            status=Listing.Status.ACTIVE,
        )

    def make_order(self, *, status=Order.Status.PENDING):
        return Order.objects.create(
            listing=self.listing,
            price=self.listing.price,
            seller=self.seller,
            buyer=self.buyer,
            status=status,
            fulfillment_method=Order.FulfillmentMethod.DELIVERY,
        )

    def make_payment(self, order, *, status=Payment.Status.PENDING):
        return Payment.objects.create(
            order=order,
            type=Payment.Type.PAYMENT,
            method=Payment.Method.CARD,
            price=order.price,
            status=status,
            provider="paymob",
            currency="EGP",
        )

    def order_notifications(self, order):
        return Notification.objects.filter(
            kind=Notification.Kind.ORDER,
            metadata__order_id=order.order_id,
        )

    def test_create_order_notifies_seller_with_actor(self):
        self.client.force_authenticate(user=self.buyer)
        response = self.client.post(
            reverse("order-list"),
            {
                "listing": self.listing.listing_id,
                "fulfillment_method": Order.FulfillmentMethod.DELIVERY,
            },
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        order = Order.objects.get(buyer=self.buyer)

        notifications = self.order_notifications(order)
        self.assertEqual(notifications.count(), 1)
        notification = notifications.get()
        self.assertEqual(notification.recipient, self.seller)
        self.assertEqual(notification.actor, self.buyer)
        self.assertEqual(notification.href, f"/orders/{order.order_id}")
        self.assertEqual(notification.metadata["event"], "order.created")
        self.assertEqual(notification.metadata["status"], Order.Status.PENDING)
        self.assertFalse(Notification.objects.filter(recipient=self.buyer).exists())
        self.assertTrue(
            AuditEvent.objects.filter(
                action="order.created", target_id=str(order.order_id)
            ).exists()
        )

    def test_buyer_cannot_buy_own_listing_and_no_notification(self):
        self.client.force_authenticate(user=self.seller)
        response = self.client.post(
            reverse("order-list"),
            {"listing": self.listing.listing_id},
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertFalse(Notification.objects.exists())
        self.assertFalse(Order.objects.exists())

    def test_payment_success_notifies_both_once(self):
        order = self.make_order()
        payment = self.make_payment(order)

        payload = {
            "order_id": order.order_id,
            "payment_id": payment.pk,
            "result": "success",
        }
        response = self.client.post(reverse("order-mock-webhook"), payload, format="json")
        self.assertEqual(response.status_code, status.HTTP_200_OK)

        order.refresh_from_db()
        payment.refresh_from_db()
        self.assertEqual(order.status, Order.Status.PAID)
        self.assertEqual(payment.status, Payment.Status.CAPTURED)

        notifications = self.order_notifications(order)
        self.assertEqual(notifications.count(), 2)
        buyer_notification = notifications.get(recipient=self.buyer)
        self.assertEqual(buyer_notification.title, "Payment confirmed")
        self.assertIsNone(buyer_notification.actor)
        seller_notification = notifications.get(recipient=self.seller)
        self.assertEqual(seller_notification.title, "Order paid")
        self.assertIsNone(seller_notification.actor)
        self.assertTrue(
            AuditEvent.objects.filter(action="order.paid", target_id=str(order.order_id)).exists()
        )
        self.assertTrue(
            AuditEvent.objects.filter(
                action="payment.captured", target_id=str(order.order_id)
            ).exists()
        )

        response = self.client.post(reverse("order-mock-webhook"), payload, format="json")
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(self.order_notifications(order).count(), 2)

        late_failure = {**payload, "result": "failure"}
        response = self.client.post(
            reverse("order-mock-webhook"), late_failure, format="json"
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        order.refresh_from_db()
        payment.refresh_from_db()
        self.assertEqual(order.status, Order.Status.PAID)
        self.assertEqual(payment.status, Payment.Status.CAPTURED)
        self.assertEqual(self.order_notifications(order).count(), 2)

    def test_payment_failure_notifies_buyer_once(self):
        order = self.make_order()
        payment = self.make_payment(order)

        payload = {
            "order_id": order.order_id,
            "payment_id": payment.pk,
            "result": "failure",
        }
        response = self.client.post(reverse("order-mock-webhook"), payload, format="json")
        self.assertEqual(response.status_code, status.HTTP_200_OK)

        order.refresh_from_db()
        payment.refresh_from_db()
        self.assertEqual(order.status, Order.Status.PENDING)
        self.assertEqual(payment.status, Payment.Status.FAILED)

        notifications = self.order_notifications(order)
        self.assertEqual(notifications.count(), 1)
        notification = notifications.get()
        self.assertEqual(notification.recipient, self.buyer)
        self.assertEqual(notification.title, "Payment failed")
        self.assertEqual(notification.metadata["event"], "payment.failed")

        response = self.client.post(reverse("order-mock-webhook"), payload, format="json")
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(self.order_notifications(order).count(), 1)

    def test_payment_failure_then_success(self):
        order = self.make_order()
        payment = self.make_payment(order)
        url = reverse("order-mock-webhook")
        base = {"order_id": order.order_id, "payment_id": payment.pk}

        self.client.post(url, {**base, "result": "failure"}, format="json")
        response = self.client.post(url, {**base, "result": "success"}, format="json")
        self.assertEqual(response.status_code, status.HTTP_200_OK)

        order.refresh_from_db()
        payment.refresh_from_db()
        self.assertEqual(order.status, Order.Status.PAID)
        self.assertEqual(payment.status, Payment.Status.CAPTURED)
        notifications = self.order_notifications(order)
        self.assertEqual(notifications.count(), 3)
        self.assertEqual(notifications.filter(recipient=self.buyer).count(), 2)
        self.assertEqual(notifications.filter(recipient=self.seller).count(), 1)

    def test_webhook_unknown_order_returns_404_without_notification(self):
        order = self.make_order()
        payment = self.make_payment(order)
        response = self.client.post(
            reverse("order-mock-webhook"),
            {"order_id": 999999, "payment_id": payment.pk, "result": "success"},
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)
        self.assertFalse(Notification.objects.exists())

    def test_cancel_notifies_seller_with_actor(self):
        order = self.make_order()
        self.client.force_authenticate(user=self.buyer)
        response = self.client.post(reverse("order-cancel", args=[order.order_id]))
        self.assertEqual(response.status_code, status.HTTP_200_OK)

        order.refresh_from_db()
        self.assertEqual(order.status, Order.Status.CANCELLED)
        self.assertIsNotNone(order.cancelled_at)

        notifications = self.order_notifications(order)
        self.assertEqual(notifications.count(), 1)
        notification = notifications.get()
        self.assertEqual(notification.recipient, self.seller)
        self.assertEqual(notification.actor, self.buyer)
        self.assertEqual(notification.metadata["event"], "order.cancelled")
        self.assertFalse(Notification.objects.filter(recipient=self.buyer).exists())
        self.assertTrue(
            AuditEvent.objects.filter(
                action="order.cancelled", target_id=str(order.order_id)
            ).exists()
        )

    def test_cancel_twice_is_idempotent_without_extra_notification(self):
        order = self.make_order(status=Order.Status.CANCELLED)
        self.client.force_authenticate(user=self.buyer)
        response = self.client.post(reverse("order-cancel", args=[order.order_id]))
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertFalse(Notification.objects.exists())

    def test_fulfill_notifies_buyer_with_actor(self):
        order = self.make_order(status=Order.Status.PAID)
        self.client.force_authenticate(user=self.seller)
        response = self.client.post(reverse("order-fulfill", args=[order.order_id]))
        self.assertEqual(response.status_code, status.HTTP_200_OK)

        order.refresh_from_db()
        self.assertEqual(order.status, Order.Status.FULFILLED)
        notifications = self.order_notifications(order)
        self.assertEqual(notifications.count(), 1)
        notification = notifications.get()
        self.assertEqual(notification.recipient, self.buyer)
        self.assertEqual(notification.actor, self.seller)
        self.assertEqual(notification.metadata["event"], "order.fulfilled")
        self.assertFalse(Notification.objects.filter(recipient=self.seller).exists())

    def test_complete_notifies_seller_with_actor(self):
        order = self.make_order(status=Order.Status.FULFILLED)
        self.client.force_authenticate(user=self.buyer)
        response = self.client.post(reverse("order-complete", args=[order.order_id]))
        self.assertEqual(response.status_code, status.HTTP_200_OK)

        order.refresh_from_db()
        self.assertEqual(order.status, Order.Status.COMPLETED)
        self.assertIsNotNone(order.completed_at)
        notifications = self.order_notifications(order)
        self.assertEqual(notifications.count(), 1)
        notification = notifications.get()
        self.assertEqual(notification.recipient, self.seller)
        self.assertEqual(notification.actor, self.buyer)
        self.assertEqual(notification.metadata["event"], "order.completed")

    def test_refund_paid_order_notifies_both_with_actor(self):
        order = self.make_order(status=Order.Status.PAID)
        self.client.force_authenticate(user=self.finance)
        response = self.client.post(reverse("order-refund", args=[order.order_id]))
        self.assertEqual(response.status_code, status.HTTP_200_OK)

        order.refresh_from_db()
        self.assertEqual(order.status, Order.Status.REFUNDED)
        notifications = self.order_notifications(order)
        self.assertEqual(notifications.count(), 2)
        self.assertEqual(notifications.filter(actor=self.finance).count(), 2)
        self.assertEqual(notifications.filter(recipient=self.buyer).count(), 1)
        self.assertEqual(notifications.filter(recipient=self.seller).count(), 1)
        self.assertTrue(
            AuditEvent.objects.filter(
                action="order.refunded", target_id=str(order.order_id)
            ).exists()
        )

    def test_refund_fulfilled_order_is_rejected(self):
        order = self.make_order(status=Order.Status.FULFILLED)
        self.client.force_authenticate(user=self.finance)
        response = self.client.post(reverse("order-refund", args=[order.order_id]))
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        order.refresh_from_db()
        self.assertEqual(order.status, Order.Status.FULFILLED)
        self.assertFalse(Notification.objects.exists())

    def test_generic_order_mutations_are_disabled(self):
        order = self.make_order()
        self.client.force_authenticate(user=self.buyer)
        url = reverse("order-detail", args=[order.order_id])

        self.assertEqual(
            self.client.patch(url, {"status": Order.Status.CANCELLED}, format="json").status_code,
            status.HTTP_405_METHOD_NOT_ALLOWED,
        )
        self.assertEqual(
            self.client.put(url, {}, format="json").status_code,
            status.HTTP_405_METHOD_NOT_ALLOWED,
        )
        self.assertEqual(
            self.client.delete(url).status_code,
            status.HTTP_405_METHOD_NOT_ALLOWED,
        )
        order.refresh_from_db()
        self.assertEqual(order.status, Order.Status.PENDING)
        self.assertFalse(Notification.objects.exists())

    def test_wrong_actor_transitions_are_forbidden_without_notification(self):
        paid_order = self.make_order(status=Order.Status.PAID)
        self.client.force_authenticate(user=self.buyer)
        response = self.client.post(reverse("order-fulfill", args=[paid_order.order_id]))
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

        fulfilled_order = self.make_order(status=Order.Status.FULFILLED)
        self.client.force_authenticate(user=self.seller)
        response = self.client.post(
            reverse("order-complete", args=[fulfilled_order.order_id])
        )
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

        response = self.client.post(reverse("order-cancel", args=[paid_order.order_id]))
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

        self.client.force_authenticate(user=self.buyer)
        response = self.client.post(reverse("order-refund", args=[paid_order.order_id]))
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)
        self.assertFalse(Notification.objects.exists())

    def test_unread_count_tracks_order_notifications(self):
        order = self.make_order(status=Order.Status.PAID)
        self.client.force_authenticate(user=self.seller)
        self.client.post(reverse("order-fulfill", args=[order.order_id]))

        self.client.force_authenticate(user=self.buyer)
        response = self.client.get(reverse("notification-unread-count"))
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["count"], 1)

        self.client.post(reverse("notification-read-all"))
        response = self.client.get(reverse("notification-unread-count"))
        self.assertEqual(response.data["count"], 0)
