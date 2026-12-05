import base64
import json
import tempfile
import threading
import unittest
from pathlib import Path
from urllib.error import HTTPError
from urllib.request import Request, urlopen

from http.server import ThreadingHTTPServer
from iq.service import IQService
from iq.server import make_handler


class IQServiceTests(unittest.TestCase):
    def setUp(self):
        self.tempdir = tempfile.TemporaryDirectory()
        self.service = IQService(Path(self.tempdir.name) / "iq.sqlite3")
        self.company = self.service.create_company(
            "Northstar Events", {"region": "Pacific Northwest", "style": "modern"}
        )

    def tearDown(self):
        self.tempdir.cleanup()

    def test_company_keys_and_context_are_tenant_scoped(self):
        other = self.service.create_company("Other Events")
        self.assertTrue(self.service.authenticate(self.company["id"], self.company["api_key"]))
        self.assertFalse(self.service.authenticate(other["id"], self.company["api_key"]))

        self.service.add_staff(self.company["id"], "Ari", "Venue manager", {"venue": "Harbor Hall"})
        self.service.add_knowledge(self.company["id"], "Venue policy", "Harbor Hall closes at 10 pm.")
        context = self.service.assistant_context(self.company["id"], "Harbor Hall")
        self.assertIn("Ari", context["company_context"])
        self.assertIn("Harbor Hall closes at 10 pm.", context["company_context"])
        self.assertNotIn("Harbor Hall", self.service.assistant_context(other["id"])["company_context"])
        self.assertIn("event coordination assistant", context["system_prompt"])

    def test_artifact_validation_and_company_isolation(self):
        self.service.add_artifact(
            self.company["id"], "logo.png", "image/png", base64.b64encode(b"logo").decode()
        )
        with self.assertRaises(ValueError):
            self.service.add_artifact(self.company["id"], "../logo.png", "image/png", "%%%")
        with self.assertRaises(ValueError):
            self.service.add_knowledge(self.company["id"], "Oversized", "x" * 100_001)

    def test_profile_update_requires_object(self):
        self.service.update_profile(self.company["id"], {"services": ["weddings"]})
        self.assertEqual(
            self.service.company(self.company["id"])["profile"]["services"], ["weddings"]
        )
        with self.assertRaises(ValueError):
            self.service.update_profile(self.company["id"], "not an object")

    def test_api_authentication_and_artifact_download(self):
        server = ThreadingHTTPServer(("127.0.0.1", 0), make_handler(self.service, "admin-secret"))
        thread = threading.Thread(target=server.serve_forever, daemon=True)
        thread.start()
        base_url = f"http://127.0.0.1:{server.server_address[1]}"

        def request(path, method="GET", token=None, body=None):
            headers = {}
            if token:
                headers["Authorization"] = "Bearer " + token
            data = None
            if body is not None:
                headers["Content-Type"] = "application/json"
                data = json.dumps(body).encode()
            return urlopen(Request(base_url + path, data=data, headers=headers, method=method))

        try:
            with self.assertRaises(HTTPError) as error:
                request("/companies", "POST", body={"name": "No auth"})
            self.assertEqual(error.exception.code, 401)
            company = json.load(
                request("/companies", "POST", "admin-secret", {"name": "API Company"})
            )
            request(
                f'/companies/{company["id"]}/artifacts',
                "POST",
                company["api_key"],
                {
                    "filename": "logo.png",
                    "media_type": "image/png",
                    "data": base64.b64encode(b"logo").decode(),
                },
            )
            listing = json.load(
                request(f'/companies/{company["id"]}/artifacts', token=company["api_key"])
            )
            artifact_id = listing["artifacts"][0]["id"]
            downloaded = request(
                f'/companies/{company["id"]}/artifacts/{artifact_id}',
                token=company["api_key"],
            )
            self.assertEqual(downloaded.read(), b"logo")
            with self.assertRaises(HTTPError) as error:
                request(f'/companies/{company["id"]}/profile', token=self.company["api_key"])
            self.assertEqual(error.exception.code, 401)
        finally:
            server.shutdown()
            server.server_close()
            thread.join()


if __name__ == "__main__":
    unittest.main()
