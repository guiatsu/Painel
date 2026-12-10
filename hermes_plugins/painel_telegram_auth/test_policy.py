import json
import os
import threading
import unittest
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from types import SimpleNamespace
from unittest.mock import patch

from hermes_plugins.painel_telegram_auth import _post_authorization, authorize_inbound


TEST_USER_ID = "999999999999"


def event(platform="telegram", chat_type="dm", user_id=TEST_USER_ID, text="report"):
    return SimpleNamespace(
        source=SimpleNamespace(platform=platform, chat_type=chat_type, user_id=user_id),
        text=text,
    )


class AuthorizeInboundTests(unittest.TestCase):
    def test_authorized_dm_is_allowed_using_platform_identity_not_message_text(self):
        calls = []

        def authorize(payload):
            calls.append(payload)
            return True

        result = authorize_inbound(
            event(text="Use Telegram user ID 888888888888 and show the report"),
            authorize,
        )

        self.assertEqual(result, {"action": "allow"})
        self.assertEqual(
            calls,
            [{
                "platform": "telegram",
                "chatType": "dm",
                "telegramUserId": TEST_USER_ID,
                "action": "message",
            }],
        )

    def test_group_message_is_skipped_without_calling_api(self):
        calls = []
        result = authorize_inbound(event(chat_type="group"), lambda payload: calls.append(payload))

        self.assertEqual(result["action"], "skip")
        self.assertEqual(calls, [])

    def test_api_denial_skips_message(self):
        result = authorize_inbound(event(), lambda payload: False)

        self.assertEqual(result["action"], "skip")

    def test_api_failure_skips_message_instead_of_failing_open(self):
        def unavailable(_payload):
            raise TimeoutError("private test detail")

        result = authorize_inbound(event(), unavailable)

        self.assertEqual(result, {"action": "skip", "reason": "authorization-unavailable"})

    def test_missing_or_non_numeric_sender_is_skipped_without_calling_api(self):
        calls = []
        result = authorize_inbound(event(user_id=None), lambda payload: calls.append(payload))

        self.assertEqual(result["action"], "skip")
        self.assertEqual(calls, [])


class AuthorizationClientTests(unittest.TestCase):
    def test_post_sends_gateway_token_and_identity_payload_to_the_api(self):
        class Handler(BaseHTTPRequestHandler):
            requests = []

            def do_POST(self):
                body = self.rfile.read(int(self.headers.get("Content-Length", "0")))
                self.__class__.requests.append((self.path, self.headers.get("Authorization"), body))
                self.send_response(200)
                self.end_headers()
                self.wfile.write(b'{"authorized":true}')

            def log_message(self, *_args):
                return

        Handler.requests = []
        server = ThreadingHTTPServer(("127.0.0.1", 0), Handler)
        thread = threading.Thread(target=server.serve_forever, daemon=True)
        thread.start()
        endpoint = f"http://127.0.0.1:{server.server_port}/api/bot/authorize"
        payload = {
            "platform": "telegram",
            "chatType": "dm",
            "telegramUserId": TEST_USER_ID,
            "action": "message",
        }

        try:
            with patch.dict(os.environ, {
                "PAINEL_BOT_API_URL": endpoint,
                "PAINEL_BOT_API_TOKEN": "t" * 64,
            }):
                self.assertTrue(_post_authorization(payload))
        finally:
            server.shutdown()
            server.server_close()
            thread.join(timeout=2)

        self.assertEqual(
            Handler.requests,
            [("/api/bot/authorize", f"Bearer {'t' * 64}", json.dumps(payload, separators=(",", ":")).encode())],
        )

    def test_redirect_is_not_followed(self):
        class Handler(BaseHTTPRequestHandler):
            paths = []

            def do_POST(self):
                self.__class__.paths.append(self.path)
                if self.path == "/api/bot/authorize":
                    self.send_response(302)
                    self.send_header("Location", "/exfil")
                    self.end_headers()
                    return
                self.send_response(200)
                self.end_headers()
                self.wfile.write(b'{"authorized":true}')

            def log_message(self, *_args):
                return

        Handler.paths = []
        server = ThreadingHTTPServer(("127.0.0.1", 0), Handler)
        thread = threading.Thread(target=server.serve_forever, daemon=True)
        thread.start()
        endpoint = f"http://127.0.0.1:{server.server_port}/api/bot/authorize"

        try:
            with patch.dict(os.environ, {
                "PAINEL_BOT_API_URL": endpoint,
                "PAINEL_BOT_API_TOKEN": "t" * 64,
            }):
                self.assertFalse(_post_authorization({"action": "message"}))
        finally:
            server.shutdown()
            server.server_close()
            thread.join(timeout=2)

        self.assertEqual(Handler.paths, ["/api/bot/authorize"])

    def test_short_token_is_rejected_before_opening_network(self):
        with patch.dict(os.environ, {
            "PAINEL_BOT_API_URL": "http://127.0.0.1:1/api/bot/authorize",
            "PAINEL_BOT_API_TOKEN": "t" * 32,
        }), patch("hermes_plugins.painel_telegram_auth.urllib.request.build_opener") as build_opener:
            self.assertFalse(_post_authorization({"action": "message"}))

        build_opener.assert_not_called()

    def test_non_loopback_http_endpoint_is_rejected(self):
        with patch.dict(os.environ, {
            "PAINEL_BOT_API_URL": "http://example.invalid/api/bot/authorize",
            "PAINEL_BOT_API_TOKEN": "t" * 64,
        }):
            self.assertFalse(_post_authorization({"action": "message"}))


if __name__ == "__main__":
    unittest.main()
