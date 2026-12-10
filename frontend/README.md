# ৳ Taka Pathao

A **bKash-style digital wallet app** built for the [Giga Exchange](https://github.com/mohammed-tahmid-sudo/Giga-Exchange) backend — made for the science fest live demo.

**Stack: Expo (React Native + TypeScript)** — one codebase that runs on **Android** (via the Expo Go app, no build required) and on the **web** (as a PWA-style site). iOS works too, but nobody cares.

---

## ★ SET YOUR BACKEND URL HERE ★

Open **`.env`** (project root) and paste your backend URL:

```env
EXPO_PUBLIC_API_URL=http://100.64.0.5:8000   <- example Tailscale IP
```

That is the **only file you need to edit** when the server moves to a different machine/IP.

| Where you run it | What to put in `.env` |
| --- | --- |
| **Anywhere — recommended (Tailscale Funnel)** | `https://Alhumdulillah.tail8ec982.ts.net` |
| Phone on your tailnet (direct, low-latency) | `http://Alhumdulillah.tail8ec982.ts.net:8000` |
| Same machine as the backend | `http://localhost:8000` |
| Phone demo over **Tailscale (IP)** | `http://100.119.208.82:8000` |
| Same Wi-Fi (LAN) | `http://192.168.x.x:8000` |

> ✅ **`https://Alhumdulillah.tail8ec982.ts.net`** works everywhere — any network, any
> browser, no Tailscale needed on the client — because your `tailscale funnel --bg 8000`
> exposes uvicorn through TLS on port 443.
>
> 🔴 **Browsers also need CORS** when they talk to the backend directly
> (`expo start --web`, or a runtime override saved in the app). `npm run web`
> avoids this with a same-origin proxy, but if you hit
> `OPTIONS /api/auth/* → 400` even though `/api/health` returns 200, set
> **`GIGA_CORS_ORIGINS=*`** in your **backend's** `.env` (then restart uvicorn).
> That's a CORS preflight rejection, not a connectivity problem.
> Native apps (Expo Go / APK) ignore CORS — any working URL is fine.
>
> `ping` only understands bare hostnames (`ping https://…` always fails — it's not an
> HTTP client). Test with: `curl https://alhumdulillah.tail8ec982.ts.net/api/health`

After changing `.env`:

```bash
npx expo start -c        # dev server (the -c clears the cache so the new URL is picked up)
```

…or rebuild the APK (see below). The URL is **baked into the bundle at build time**.

> **You can also change it live, without rebuilding:** in the app go to
> **Profile → Backend settings** (or tap **⚙ Backend settings** at the bottom of
> the Login/Register screen), paste the URL and press **"Use this URL"**.
>
> **`.env` always wins on reload.** A URL entered in the app is a *session-only*
> override — it is **not persisted**, so restarting the app always goes back to
> `EXPO_PUBLIC_API_URL`. That means a bad URL can never get stuck again. Press
> **"Reset to .env"** to switch back immediately.
>
> **⚠️ Edited `.env` and nothing changed?** Reload the app (or restart
> `npx expo start -c`). On `npm run web`, restart the server so the proxy picks
> up the new value; the web app itself always gets the backend from the proxy.

---

## Quick start — run it right now

### 0. Start the backend (if not already running)

```bash
cd Giga-Exchange            # your backend repo
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env        # then set GIGA_CORS_ORIGINS=* if you want the web dev mode
python -m server.app --init-db
uvicorn server.app:app --host 0.0.0.0 --port 8000
```

### 1. Android (primary demo path — zero build)

```bash
cd TakaPathao
npx expo start
```

- Install **[Expo Go](https://expo.dev/go)** on your Android phone.
- Make sure `.env` has your Tailscale URL.
- Scan the QR code with Expo Go → the app opens on your phone.
- Camera QR scanning works inside Expo Go.

### 2. Web (bonus)

```bash
npm run web        # = expo export --platform web + serve with /api proxy
```

Open `http://localhost:8081`.

- The web build **always talks to its own origin**: `scripts/serve-web.js`
  serves the static app and **proxies `/api/*` to the backend** → **zero CORS issues**.
- The proxy targets the **`EXPO_PUBLIC_API_URL` from `.env`** (the same URL baked
  into the app) by default; override just the proxy with
  `BACKEND_URL=http://100.x.x.x:8000 npm run web` if the backend runs elsewhere.
- The web UI has a manual QR-payload paste box (browser camera access is limited
  inside iframes; the Android camera scan is the real deal).

> Why not `expo start --web`? That also works for UI development, but there is
> no proxy in dev, so the browser then calls the `.env` URL directly and your
> backend needs `GIGA_CORS_ORIGINS=*` in its `.env`. `npm run web` avoids that
> completely.

### 3. Build a real APK (optional, for installing on any phone)

```bash
npm install -g eas-cli
eas login                     # free Expo account
eas build -p android --profile preview
```

- The `preview` profile in `eas.json` produces an installable **`.apk`**.
- EAS uploads the project **including `.env`**, so double-check the URL there
  before building: `cat .env`.
- Install the APK on any Android phone — no Expo Go needed.

---

## Demo accounts (seeded by the backend)

| Phone | Password | Balance |
| --- | --- | --- |
| `01711111111` | `Password123!` | ৳1,000.00 |
| `01722222222` | `Password123!` | ৳2,500.00 |

> Phone numbers are **exactly 11 digits and must start with `01`** (e.g. `01712345678`).

The login screen has a **✨ Demo account** tap-to-fill chip — one tap for the judges.

**Add Money (top-up):** Profile/Add Money uses the backend's demo-fund endpoint.
Default admin token: `change-me-admin-token` (from `GIGA_ADMIN_TOKEN` in the
backend's `.env`). New accounts start at ৳0, so use this during the demo.

---

## Features

- 📱 Register / Login / Logout (phone-number ID, bearer-token sessions)
- 💰 Balance card with live refresh
- 📤 Send money (amount, description, confirm step, idempotency key, instant update)
- 📥 Transaction history with All / Sent / Received filters
- 📷 Scan & Pay — camera QR scanner (signed `gigaexchange://pay` payloads) + manual paste fallback
- 🧾 My QR — server-generated signed QR, share/copy payload
- ➕ Add Money — demo-fund top-up with admin token
- 🔑 Change password
- 🛠 Backend settings — shows the server URL, **Test connection** with live health status, temporarily switch URL; reachable **before login** too
- 🌐 Offline awareness — clear banner if the server is unreachable

## Project structure

```
TakaPathao/
├── .env                     ← ★ paste your backend URL here ★
├── app.json                 ← app name, icon, camera + cleartext permissions
├── eas.json                 ← APK build profile (preview)
├── scripts/serve-web.js     ← web server + same-origin /api proxy
├── src/
│   ├── config.ts            ← URL resolution (.env / same-origin / runtime override)
│   ├── api/client.ts        ← typed fetch client for all 13 backend endpoints
│   ├── store/auth.tsx       ← session restore, login/register/logout
│   ├── theme.ts             ← bKash-style magenta design tokens
│   ├── components/          ← buttons, inputs, cards, transaction rows, SVG icons
│   ├── screens/             ← Login, Register, BackendSettings, Home, History,
│   │                          SendMoney, Scan, QRPay, MyQR, Profile,
│   │                          ChangePassword, DemoFund
│   └── navigation/          ← auth stack ↔ tab navigator
└── assets/icon.png          ← app icon (also used as splash)
```

## How the backend URL flows

```
.env  EXPO_PUBLIC_API_URL ──► baked into bundle at start/build (always wins on reload)
                                │
        ┌───────────────────────┼───────────────────────────────┐
        ▼                       ▼                               ▼
   Android (Expo Go / APK)   Web (npm run web)          Backend settings screen
   uses the baked URL        same origin + proxy        session-only URL
   (your Tailscale IP)       to the baked URL           forgotten on reload
```

> In-app Backend settings are reachable **without logging in** from the
> **⚙ Backend settings** button at the bottom of Login/Register, and after login
> from **Profile → Backend settings**.

## Troubleshooting

| Problem | Fix |
| --- | --- |
| "Cannot reach the server" but the server log shows `GET /api/health … 200` | The request ARRIVES — the browser is refusing the response. Look for **`OPTIONS /api/auth/* … 400`** in the logs: that's a CORS preflight rejection (the origin isn't allowed). Fix: set `GIGA_CORS_ORIGINS=*` in the **backend's** `.env` and restart uvicorn. Verify: `curl -si https://alhumdulillah.tail8ec982.ts.net/api/health` must include `access-control-allow-origin: *`. |
| "Cannot reach the server" and nothing new in the log | URL wrong or port closed. Use `https://Alhumdulillah.tail8ec982.ts.net` (Funnel — works everywhere) or `http://Alhumdulillah.tail8ec982.ts.net:8000` (direct tailnet); backend must run with `--host 0.0.0.0`. Test with curl from the same device the app runs on — don't use a raw public IP. |
| URL seems "stuck" / `.env` edits ignored | `.env` now always wins on app reload; the old persisted override is purged at startup. Reload the app (web: hard-refresh) and restart `npm run web` after editing `.env`. If a session URL is active, press **Reset to .env**. |
| Changed `.env` but nothing happened | Restart with cache cleared: `npx expo start -c`. |
| Phone can't reach the backend | Use the machine's **Tailscale IP** (`100.x.x.x`), not `localhost` — `localhost` on the phone means the phone itself. |
| Web fetch CORS error | Any browser call to a **different origin** needs `GIGA_CORS_ORIGINS=*` in the **backend's** `.env` (restart uvicorn). This affects `expo start --web` and any session URL set in Backend settings. `npm run web` needs nothing (same-origin proxy). |
| Camera doesn't open | On web inside an iframe that's expected — use the paste box. On Android, allow the camera permission when Expo Go asks. |
| "Admin token required" on Add Money | Backend `.env` must define `GIGA_ADMIN_TOKEN` (default `change-me-admin-token`); type the same value in the app. |
| APK can't call `http://` server | Already handled — `expo-build-properties` enables cleartext HTTP for Android. |
| Login says rate-limited | Backend allows 5 attempts / 15 min per number — wait or use the other demo account. |

## Verification

The app was verified end-to-end against a live instance of this backend
(headless-browser test, all passing):

- login with demo account → balance rendered
- send ৳12.50 (review → confirm) → transaction id `TXN-…` → balance decreased by exactly ৳12.50
- history lists the transfer · profile shows phone + **Backend: Connected**
- web scan fallback renders · zero console/page errors
- TypeScript clean; web **and** Android Hermes bundles compile
