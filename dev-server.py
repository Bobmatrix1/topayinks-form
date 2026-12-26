"""Local dev server for the standalone form site.

Serves dist/ and routes /api/submit-intake to the exact Vercel serverless function,
so the full form + Telegram flow can be tested locally without `vercel dev`.
Set TELEGRAM_BOT_TOKEN and TELEGRAM_CHAT_ID before running.
"""
from __future__ import annotations

import io
import json
import os
import sys
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "api"))
import submit_intake  # noqa: E402


class DevHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=os.path.join(HERE, "dist"), **kwargs)

    def do_OPTIONS(self):
        self.send_response(200)
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        self.end_headers()

    def do_POST(self):
        if self.path.split("?")[0] != "/api/submit-intake":
            self.send_error(404)
            return
        length = int(self.headers.get("Content-Length") or 0)
        req = type("Req", (), {
            "method": "POST",
            "headers": dict(self.headers),
            "rfile": io.BytesIO(self.rfile.read(length)),
        })()
        res = submit_intake.handler(req)
        payload = res.get("body")
        body = payload.encode("utf-8") if isinstance(payload, str) else json.dumps(payload).encode("utf-8")
        self.send_response(res["statusCode"])
        self.send_header("Content-Type", "application/json")
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        if self.path.startswith("/api/"):
            self.send_error(404)
            return
        super().do_GET()


if __name__ == "__main__":
    if os.environ.get("MOCK_TELEGRAM") == "1":
        # Local UI/function testing without sending real Telegram messages
        submit_intake._post = lambda token, method, data=None, files=None: {"ok": True, "result": {"method": method}}
    port = int(os.environ.get("PORT") or 8090)
    print(f"Form site at http://127.0.0.1:{port}")
    ThreadingHTTPServer(("127.0.0.1", port), DevHandler).serve_forever()
