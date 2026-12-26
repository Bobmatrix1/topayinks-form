# Topayinks Management Information Form — Vercel Only

A **standalone** Liquid Glass form website for management to submit all property details, current room prices, and photos for all 11 apartments on one page, delivered straight to **Telegram**. **No Render, no backend server, no database required.**

## Architecture
```
form-site/
├── index.html, src/            React + Vite + Tailwind + Framer Motion (static site)
├── api/submit_intake.py        Vercel Python Serverless Function → Telegram Bot API
├── api/requirements.txt        httpx
├── vercel.json                 build + SPA rewrites + Python 3.12 function
└── dev-server.py               local preview server (serves dist/ + /api/submit-intake)
```

## Deploy to Vercel (5 minutes)
1. Import this **`form-site`** folder as a new Vercel project (Framework: Vite).
   - Build command: `npm run build`
   - Output directory: `dist`
   - `vercel.json` configures the Python serverless function automatically.
2. In **Vercel → Project Settings → Environment Variables**, add:
   - `TELEGRAM_BOT_TOKEN` — from [@BotFather](https://t.me/BotFather) (`/newbot`)
   - `TELEGRAM_CHAT_ID` — your personal or group chat ID (send `/start` to your bot, then open `https://api.telegram.org/bot<TOKEN>/getUpdates`)
   - **Optional (recommended for photos):** `VITE_CLOUDINARY_CLOUD_NAME` and `VITE_CLOUDINARY_UPLOAD_PRESET` — create a free Cloudinary account → Settings → Upload → **Upload presets** → Add preset with **Signing mode: Unsigned**.
3. Deploy. Open your Vercel URL, fill a few fields, attach a photo, and press **Submit to Telegram**.

> Without Cloudinary, the form still works: photos under ~3 MB total are sent directly as base64 through the serverless function. With Cloudinary, photos upload directly from the browser and there is no practical size limit.

## Why this works on Vercel alone
- The Telegram bot token and chat ID live **only** in the serverless function environment — never in browser code.
- The function formats the full report (master sections + all 11 apartments), splits long text into Telegram-sized parts, and sends each attachment as a **downloadable document** (`sendDocument`) at original full resolution with its field label and room name — no Telegram image compression.
- No persistent process or local disk is needed: Vercel's serverless function handles each submit on demand.

## Local testing
```powershell
cd form-site
npm install
npm run build
# set TELEGRAM_BOT_TOKEN / TELEGRAM_CHAT_ID in your environment (or .env.local loaded by your shell)
python dev-server.py
```
Open `http://127.0.0.1:8090`.

## Notes
- This is the **management form only** — the full Topayinks guest booking website still needs a Python server (Render/Railway/Fly.io) plus Firebase/Firestore & Paystack.
- To hide the form from search engines, `index.html` includes `<meta name="robots" content="noindex, nofollow">`.
- Responses go to Telegram; there is no database. For an optional archive, add Firebase Firestore credentials to the serverless function.
