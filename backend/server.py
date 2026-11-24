import os
import sys
from django.conf import settings
from django.core.management import execute_from_command_line
from django.http import JsonResponse
from django.urls import path

BASE_DIR = os.path.dirname(os.path.abspath(__file__))

if not settings.configured:
    settings.configure(
        DEBUG=True,
        SECRET_KEY="dev-secret-key-change-in-production",
        ROOT_URLCONF=__name__,
        ALLOWED_HOSTS=["*"],
        MIDDLEWARE=[
            "django.middleware.common.CommonMiddleware",
        ],
    )


def home(request):
    return JsonResponse({"status": "ok", "message": "Django server is running"})


def health(request):
    return JsonResponse({"status": "healthy"})


urlpatterns = [
    path("", home, name="home"),
    path("health/", health, name="health"),
]

if __name__ == "__main__":
    os.environ.setdefault("DJANGO_SETTINGS_MODULE", __name__)
    # Defaults to `runserver 8000` if no subcommand is passed
    args = sys.argv[1:] if len(sys.argv) > 1 else ["runserver", "127.0.0.1:8000"]
    execute_from_command_line([sys.argv[0], *args])