from django.urls import path

from .realtime import ChatConsumer

websocket_urlpatterns = [
    path("ws/chat/", ChatConsumer.as_asgi()),
    path("ws/chat", ChatConsumer.as_asgi()),
]
