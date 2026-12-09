from django.test import RequestFactory, SimpleTestCase, override_settings

from marketplace.api.throttling import is_internal_request
from marketplace.api.views import ListingViewSet


class InternalRequestTests(SimpleTestCase):
    def _request(self, key=None):
        request = RequestFactory().get("/api/v1/listings/")
        if key is not None:
            request.META["HTTP_X_ITTIFAQ_INTERNAL_KEY"] = key
        return request

    @override_settings(INTERNAL_API_KEY="shared-secret")
    def test_matching_key_is_trusted(self):
        self.assertTrue(is_internal_request(self._request("shared-secret")))

    @override_settings(INTERNAL_API_KEY="shared-secret")
    def test_wrong_or_missing_key_is_not_trusted(self):
        self.assertFalse(is_internal_request(self._request("wrong")))
        self.assertFalse(is_internal_request(self._request()))

    @override_settings(INTERNAL_API_KEY="")
    def test_bypass_disabled_without_configured_key(self):
        self.assertFalse(is_internal_request(self._request("")))

    @override_settings(INTERNAL_API_KEY="shared-secret")
    def test_internal_request_skips_read_throttles(self):
        view = ListingViewSet()
        view.request = self._request("shared-secret")
        view.format_kwarg = None
        self.assertEqual(view.get_throttles(), [])

    @override_settings(INTERNAL_API_KEY="shared-secret")
    def test_internal_key_does_not_skip_write_throttles(self):
        request = RequestFactory().post("/api/v1/listings/")
        request.META["HTTP_X_ITTIFAQ_INTERNAL_KEY"] = "shared-secret"
        view = ListingViewSet()
        view.request = request
        view.format_kwarg = None
        self.assertNotEqual(view.get_throttles(), [])
