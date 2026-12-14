from django.urls import reverse
from django.utils import timezone
from rest_framework import status
from rest_framework.test import APITestCase

from marketplace.models import Category, Conversation, Listing, Message, Notification, User


def make_user(phone, name):
    user = User.objects.create_user(phone=phone, user_name=name)
    user.phone_verified_at = timezone.now()
    user.save(update_fields=["phone_verified_at"])
    return user


class ActivityTests(APITestCase):
    def setUp(self):
        self.category = Category.objects.create(name="Home")
        self.buyer = make_user("+971501000301", "Buyer")
        self.seller = make_user("+971501000302", "Seller")
        self.listing = Listing.objects.create(
            title="Brass lantern",
            slug="brass-lantern",
            price="120.00",
            category=self.category,
            seller=self.seller,
            status=Listing.Status.ACTIVE,
        )

    def test_threads_and_unread_counts(self):
        conversation = Conversation.objects.create(
            listing=self.listing,
            buyer=self.buyer,
            seller=self.seller,
        )
        first = Message.objects.create(
            conversation=conversation,
            sender=self.buyer,
            type=Message.Type.TEXT,
            body="Is this available?",
        )
        Message.objects.create(
            conversation=conversation,
            sender=self.buyer,
            type=Message.Type.TEXT,
            body="Can you hold it?",
        )
        Message.objects.create(
            conversation=conversation,
            sender=self.seller,
            type=Message.Type.TEXT,
            body="Yes, until Thursday.",
        )

        self.client.force_authenticate(user=self.seller)
        count = self.client.get(reverse("inquiry-unread-count"))
        self.assertEqual(count.status_code, status.HTTP_200_OK)
        self.assertEqual(count.data["count"], 2)

        threads = self.client.get(reverse("inquiry-threads"))
        self.assertEqual(threads.status_code, status.HTTP_200_OK)
        self.assertEqual(len(threads.data), 1)
        thread = threads.data[0]
        self.assertEqual(thread["key"], str(conversation.conversation_id))
        self.assertEqual(thread["unread"], 2)
        self.assertEqual(len(thread["messages"]), 3)
        self.assertEqual(thread["last_message"], "Yes, until Thursday.")

        read = self.client.post(
            reverse("inquiry-read"),
            {"thread": thread["key"]},
            format="json",
        )
        self.assertEqual(read.status_code, status.HTTP_200_OK)
        self.assertEqual(read.data["updated"], 2)
        self.assertEqual(
            self.client.get(reverse("inquiry-unread-count")).data["count"], 0
        )

        reply = self.client.post(
            reverse("inquiry-reply"),
            {"inquiry_id": first.message_id, "message": "Still interested?"},
            format="json",
        )
        self.assertEqual(reply.status_code, status.HTTP_201_CREATED)
        self.assertEqual(reply.data["sender"], self.seller.pk)
        self.assertEqual(reply.data["recipient"], self.buyer.pk)

        self.client.force_authenticate(user=self.buyer)
        self.assertEqual(
            self.client.get(reverse("notification-unread-count")).data["count"], 1
        )

    def test_contact_creates_notification_and_can_be_read(self):
        self.client.force_authenticate(user=self.buyer)
        response = self.client.post(
            reverse("listing-contact", args=[self.listing.listing_id]),
            {"message": "Is this still for sale?"},
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(Notification.objects.filter(recipient=self.seller).count(), 1)

        self.client.force_authenticate(user=self.seller)
        listing = self.client.get(reverse("notification-list"))
        self.assertEqual(listing.status_code, status.HTTP_200_OK)
        self.assertEqual(listing.data["results"][0]["kind"], "message")

        read_all = self.client.post(reverse("notification-read-all"))
        self.assertEqual(read_all.status_code, status.HTTP_200_OK)
        self.assertEqual(read_all.data["updated"], 1)
        self.assertEqual(
            self.client.get(reverse("notification-unread-count")).data["count"], 0
        )
