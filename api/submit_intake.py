"""Vercel Python Serverless Function — Topayinks Management Form → Telegram.

Environment variables (set in Vercel → Project Settings → Environment Variables):
  TELEGRAM_BOT_TOKEN   (required) bot token from @BotFather
  TELEGRAM_CHAT_ID     (required) your chat or group id
  MAX_PAYLOAD_BYTES    (optional, default 4_200_000 — Vercel body limit ~4.5 MB)
"""
from __future__ import annotations

import base64
import html
import json
import os
import secrets
import string
from datetime import datetime, timezone
from typing import Any, Dict, List

import httpx

TELEGRAM_API = "https://api.telegram.org"
MAX_CHARS = 3800


def _respond(status: int, body: dict) -> dict:
    return {
        "statusCode": status,
        "headers": {"Content-Type": "application/json", "Access-Control-Allow-Origin": "*"},
        "body": json.dumps(body),
    }


def _esc(value: Any) -> str:
    return html.escape(str(value or ""), quote=False)


def _ref() -> str:
    return "FORM-" + "".join(secrets.choice("ABCDEFGHJKLMNPQRSTUVWXYZ23456789") for _ in range(8))


def _chunks(text: str, limit: int = MAX_CHARS) -> List[str]:
    if len(text) <= limit:
        return [text]
    out, cur = [], ""
    for line in text.split("\n"):
        if len(cur) + len(line) + 1 > limit and cur:
            out.append(cur.rstrip())
            cur = ""
        while len(line) > limit:
            if cur:
                out.append(cur.rstrip())
                cur = ""
            out.append(line[:limit])
            line = line[limit:]
        cur += line + "\n"
    if cur.strip():
        out.append(cur.rstrip())
    return out


def format_report(payload: Dict[str, Any], sub_id: str, now: str) -> str:
    answers = payload.get("answers") or {}
    spec = payload.get("form_spec") or {}
    parts = [
        "🏛️ <b>TOPAYINKS — MANAGEMENT INFORMATION FORM</b>",
        f"📌 Submission: <code>{_esc(sub_id)}</code> · 🕒 {_esc(now)}",
        f"👤 Submitted by: {_esc(payload.get('submitted_by') or 'Management')}",
        "",
    ]
    total, answered = 0, 0
    for form in spec.get("forms", []):
        is_apt = form.get("key") == "apartment"
        parts.append(f"\n{'🏢' if is_apt else '📋'} <b>{_esc(form['title'].split(' — ')[-1])}</b>")
        if is_apt:
            continue
        for sec in form.get("sections", []):
            lines = []
            for q in sec.get("questions", []):
                total += 1
                val = answers.get(q["id"])
                if isinstance(val, str):
                    val = val.strip()
                if val:
                    answered += 1
                if q.get("type") == "FILE_UPLOAD":
                    continue
                lines.append(f"• <b>{_esc(q['prompt'])}</b>: {_esc(val or '—')}")
            if lines:
                parts.append(f"\n<b>{_esc(sec['title'])}</b>")
                parts.extend(lines)

    apt_spec = next((f for f in spec.get("forms", []) if f.get("key") == "apartment"), None)
    if apt_spec:
        parts.append("\n🛏️ <b>APARTMENT-BY-APARTMENT DETAILS</b>")
        for room in payload.get("rooms", []):
            room_ans = answers.get(f"apt::{room}::__answers__") or {}
            lines = []
            for sec in apt_spec.get("sections", []):
                for q in sec.get("questions", []):
                    if q.get("type") == "FILE_UPLOAD":
                        continue
                    total += 1
                    val = str(room_ans.get(q["id"]) or "").strip()
                    if val:
                        answered += 1
                    lines.append(f"  • <b>{_esc(q['prompt'])}</b>: {_esc(val or '—')}")
            parts.append(f"\n<b>🏠 {_esc(room)}</b>")
            parts.extend(lines)

    urls = payload.get("image_urls") or []
    b64 = payload.get("files_base64") or []
    if urls or b64:
        parts.append(f"\n📎 <b>{len(urls) + len(b64)} attachment(s)</b> — sent separately.")
        for item in urls:
            parts.append(f"  • {_esc(item.get('label', 'Photo'))}: {_esc(item.get('url', ''))}")

    return f"✅ <b>Answers: {answered}/{total}</b> · 📎 {len(urls) + len(b64)} files\n" + "\n".join(parts)


def _post(token: str, method: str, data: dict = None, files: dict = None) -> dict:
    url = f"{TELEGRAM_API}/bot{token}/{method}"
    with httpx.Client(timeout=45.0) as client:
        resp = client.post(url, data=data, files=files) if files else client.post(url, data=data)
    try:
        body = resp.json()
    except Exception:
        raise RuntimeError("Telegram returned an unreadable response")
    if resp.status_code >= 400 or not body.get("ok"):
        desc = str(body.get("description") or f"HTTP {resp.status_code}").replace(token, "***")
        raise RuntimeError(desc)
    return body


def deliver(token: str, chat_id: str, text: str, urls: List[dict], b64_files: List[dict]) -> dict:
    sent_messages, sent_files, errors = 0, 0, []
    chunks = _chunks(text)
    for i, chunk in enumerate(chunks):
        prefix = f"<b>Part {i + 1}/{len(chunks)}</b>\n" if len(chunks) > 1 else ""
        try:
            _post(token, "sendMessage", {
                "chat_id": chat_id, "text": prefix + chunk,
                "parse_mode": "HTML", "disable_web_page_preview": "true",
            })
            sent_messages += 1
        except Exception as exc:
            errors.append(str(exc))

    # Always send original full-resolution files as downloadable documents
    # (sendPhoto compresses images for display in Telegram).
    for item in urls:
        url = str(item.get("url") or "")
        if not url.startswith("https://"):
            continue
        caption = _esc(f"📎 {item.get('label', 'Attachment')}: {item.get('filename', 'photo')}")[:1000]
        try:
            _post(token, "sendDocument", {"chat_id": chat_id, "caption": caption, "document": url})
            sent_files += 1
        except Exception as exc:
            errors.append(f"{item.get('filename')}: {exc}")

    for item in b64_files:
        try:
            raw = base64.b64decode(str(item.get("data") or ""), validate=True)
        except Exception:
            errors.append("Invalid base64 attachment")
            continue
        ctype = str(item.get("content_type") or "application/octet-stream")
        filename = str(item.get("filename") or "attachment")[:180]
        caption = _esc(f"📎 {item.get('label', 'Attachment')}: {filename}")[:1000]
        try:
            _post(token, "sendDocument", {"chat_id": chat_id, "caption": caption},
                  {"document": (filename, raw, ctype)})
            sent_files += 1
        except Exception as exc:
            errors.append(f"{filename}: {exc}")
    return {"sent": (sent_messages + sent_files) > 0, "messages": sent_messages,
            "files": sent_files, "errors": errors}


def _handle(payload: dict) -> tuple[int, dict]:
    token = os.environ.get("TELEGRAM_BOT_TOKEN", "")
    chat_id = os.environ.get("TELEGRAM_CHAT_ID", "")
    if not token or not chat_id:
        return 503, {
            "detail": "Telegram is not configured. Set TELEGRAM_BOT_TOKEN and TELEGRAM_CHAT_ID in Vercel environment variables.",
            "saved": False,
        }
    if not isinstance(payload, dict) or not isinstance(payload.get("answers"), dict):
        return 400, {"detail": "Missing answers"}

    sub_id = _ref()
    now = datetime.now(timezone.utc).isoformat()
    text = format_report(payload, sub_id, now)
    try:
        result = deliver(token, chat_id, text, payload.get("image_urls") or [], payload.get("files_base64") or [])
    except Exception as exc:
        return 502, {"detail": str(exc).replace(token, "***"), "saved": False}

    if not result["sent"]:
        return 502, {"detail": "Telegram delivery failed: " + "; ".join(result["errors"]), "saved": False}

    return 200, {
        "submission_id": sub_id,
        "saved": True,
        "telegram_sent": True,
        "telegram_messages": result["messages"],
        "telegram_files": result["files"],
        "telegram_errors": result["errors"],
    }


# Vercel Python Serverless Function entry point
from http.server import BaseHTTPRequestHandler

class handler(BaseHTTPRequestHandler):
    def _send(self, status: int, body: dict):
        data = json.dumps(body).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def do_OPTIONS(self):
        self._send(200, {"ok": True})

    def do_POST(self):
        length = int(self.headers.get("Content-Length") or 0)
        max_bytes = int(os.environ.get("MAX_PAYLOAD_BYTES") or 4_200_000)
        if length > max_bytes:
            return self._send(413, {"detail": "Submission too large. Enable Cloudinary photo upload or attach fewer photos."})
        raw = self.rfile.read(length) if length else b""
        try:
            payload = json.loads(raw.decode("utf-8"))
        except Exception:
            return self._send(400, {"detail": "Invalid JSON payload"})
        status, body = _handle(payload)
        return self._send(status, body)
