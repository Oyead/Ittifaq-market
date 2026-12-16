BACKEND_PREFIXES = ("/api/", "/health", "/ws/")


class BackendTrailingSlashMiddleware:
    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        path = request.path_info
        if path and not path.endswith("/") and path.startswith(BACKEND_PREFIXES):
            request.path_info = f"{path}/"
            request.path = f"{request.META.get('SCRIPT_NAME', '')}{request.path_info}"
        return self.get_response(request)
