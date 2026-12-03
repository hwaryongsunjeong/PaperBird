import unittest

import httpx

from backend_client import BackendClient, BackendConfig
from contracts import AuthContext
from metadata import MetadataQuery


class BackendClientTests(unittest.TestCase):
    def setUp(self):
        self.auth=AuthContext(request_id="r",user_id="alice",workspace_id="studio-a")

    def client(self,data):
        return BackendClient(transport=httpx.MockTransport(lambda req:httpx.Response(200,json=data)))

    def test_only_loopback_backends_allowed(self):
        for url in ("https://example.com","http://example.com","http://127.0.0.1@evil.test"):
            with self.subTest(url=url),self.assertRaises(ValueError):
                BackendConfig(identity_base_url=url).validate()

    def test_auth_boolean_is_strict(self):
        self.assertTrue(self.client({"authenticated":True}).authorize(self.auth))
        for value in ("false",1,None):
            with self.subTest(value=value),self.assertRaises(ValueError):
                self.client({"authenticated":value}).authorize(self.auth)

    def test_acl_version_is_strict(self):
        self.assertEqual(self.client({"allowed":True,"version":1}).recheck(self.auth,"shared")["version"],1)
        for data in ({"allowed":"false","version":1},{"allowed":True,"version":True},{"allowed":True,"version":0}):
            with self.subTest(data=data),self.assertRaises(ValueError):
                self.client(data).recheck(self.auth,"shared")

    def test_metadata_projection_rejects_hidden_fields_and_wrong_types(self):
        base={"status":"ok","count":1,"records":[{"title":"가상 보고","created_at":"2026-12-01T09:00:00+09:00","creator":"밥","authors":["앨리스"]}]}
        self.assertEqual(self.client(base).metadata(self.auth,MetadataQuery()).count,1)
        for hidden in ("content","summary","viewer_ids","status","version"):
            changed={**base,"records":[{**base["records"][0],hidden:"private"}]}
            with self.subTest(field=hidden),self.assertRaises(ValueError):
                self.client(changed).metadata(self.auth,MetadataQuery())
        with self.assertRaises(ValueError):
            self.client({**base,"count":True}).metadata(self.auth,MetadataQuery())


if __name__=="__main__":
    unittest.main()
