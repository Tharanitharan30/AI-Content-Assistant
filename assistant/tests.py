import json
from unittest.mock import patch

from django.test import Client, TestCase, override_settings

from .models import Content


@override_settings(ALLOWED_HOSTS=["testserver", "127.0.0.1", "localhost"])
class GenerateViewTests(TestCase):
    def setUp(self):
        self.client = Client()

    @patch("assistant.views.generate_content", return_value="Generated blog content")
    def test_generate_returns_json_and_saves_content(self, mocked_generate_content):
        response = self.client.post(
            "/generate/",
            data=json.dumps(
                {
                    "prompt": "Make me a blog about football.",
                    "tone": "Professional",
                    "length": "Medium",
                }
            ),
            content_type="application/json",
        )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response["Content-Type"], "application/json")
        self.assertEqual(response.json()["success"], True)
        self.assertEqual(response.json()["content"], "Generated blog content")
        self.assertEqual(Content.objects.count(), 1)

        mocked_generate_content.assert_called_once_with(
            "Make me a blog about football.",
            "blog",
            "Professional",
            "Medium",
        )

    def test_generate_rejects_invalid_json(self):
        response = self.client.post(
            "/generate/",
            data="{bad json",
            content_type="application/json",
        )

        self.assertEqual(response.status_code, 400)
        self.assertEqual(response.json()["success"], False)
        self.assertIn("Invalid JSON body", response.json()["error"])

    @patch("assistant.views.generate_content", side_effect=Exception("Gemini exploded"))
    def test_generate_returns_json_error_when_generation_fails(self, mocked_generate_content):
        response = self.client.post(
            "/generate/",
            data=json.dumps(
                {
                    "prompt": "Make me a blog about football.",
                    "tone": "Professional",
                    "length": "Medium",
                }
            ),
            content_type="application/json",
        )

        self.assertEqual(response.status_code, 500)
        self.assertEqual(response.json()["success"], False)
        self.assertEqual(response.json()["error"], "Gemini exploded")
        self.assertEqual(Content.objects.count(), 0)
        self.assertEqual(mocked_generate_content.call_count, 1)
