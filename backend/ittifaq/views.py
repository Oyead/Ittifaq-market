from django.http import JsonResponse


def home(request):
    return JsonResponse({"status": "ok", "message": "Django server is running"})


def health(request):
    return JsonResponse({"status": "healthy"})
