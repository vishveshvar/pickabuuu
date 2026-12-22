# Google Sign-In — Setup

"Continue with Google" is fully built (web). It stays **hidden/disabled until you
add a Google OAuth Client ID** — then it lights up automatically.

---

## 1. Create a Google OAuth Client ID (one-time)

1. Go to **https://console.cloud.google.com** → create/select a project.
2. **APIs & Services → OAuth consent screen**
   - User type: **External** → fill app name (Pickabuuu), support email, logo, your
     domain, and a link to your privacy policy (`https://pickabuuu.com/privacy`).
   - Add yourself as a **Test user** while it's unverified.
3. **APIs & Services → Credentials → Create credentials → OAuth client ID**
   - Application type: **Web application**
   - **Authorized JavaScript origins** (add all you use):
     - `https://pickabuuu.com`
     - `http://localhost:8080`  (local web dev)
   - Create → copy the **Client ID** (looks like `1234-abc.apps.googleusercontent.com`).

> Only the **Client ID** is needed. The frontend uses it to request a token; the
> backend uses the same ID to verify that token. No client secret required for this flow.

---

## 2. Configure the Client ID

The **same** Client ID goes in two places:

### Backend (verifies the token) — runtime env
- Local: add to `backend/.env`
  ```
  GOOGLE_CLIENT_ID=1234-abc.apps.googleusercontent.com
  ```
- Production: set `GOOGLE_CLIENT_ID` in your VPS `.env` (it's already wired into
  `deploy/docker-compose.yml`).

### Frontend (shows the button) — BUILD-time env
Vite bakes this in **at build time**, so it must be present when the frontend is built.
- Local: create `frontend/.env`
  ```
  VITE_GOOGLE_CLIENT_ID=1234-abc.apps.googleusercontent.com
  ```
- Production (CI): add a **GitHub Actions secret** named `VITE_GOOGLE_CLIENT_ID`
  (Repo → Settings → Secrets and variables → Actions). The workflow already passes it
  to the frontend image build.

---

## 3. How it works

- **New users** → first Google sign-in creates their account (email verified by
  Google, 3 free credits, referral code) and logs them in. They can fill in phone /
  city later on the Profile page.
- **Existing users** (same email) → Google just logs them in and links the account.
- Endpoint: `POST /api/auth/google` verifies the Google ID token and returns the same
  JWT session as a normal login.

---

## 4. Test it locally

1. Backend running (`cd backend && npm run dev`) with `GOOGLE_CLIENT_ID` set.
2. Frontend running with `VITE_GOOGLE_CLIENT_ID` set (`npm run dev`).
3. Open the auth page → the **real Google button** appears → click → pick an account →
   you're signed in.

If `VITE_GOOGLE_CLIENT_ID` is missing, the button shows the old disabled **"Soon"**
state (safe fallback) — that's how you know the env var isn't being read.

---

## 5. ⚠️ Mobile app (WebView) caveat

Google **blocks OAuth inside embedded WebViews** (`403 disallowed_useragent`). So
"Continue with Google" works in **browsers** but **will fail inside the Flutter
WebView app**. Making it work in the app is separate native work — open the Google
flow in an external browser / Chrome Custom Tab, or use the native `google_sign_in`
plugin and bridge the token. Ask when you want that done; email/password login still
works in the app meanwhile.
