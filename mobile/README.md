# Pickabuuu — Mobile (Flutter)

Flutter app for Pickabuuu. Talks to the same backend API as the web app
(`../backend`, default `http://localhost:4000/api`).

## Getting started

Run `flutter create` **into this folder** (note the trailing `.`):

```bash
cd mobile
flutter create --org com.pickabuuu --project-name pickabuuu .
flutter run
```

## API base URL

Point the app at the backend:
- Local (Android emulator): `http://10.0.2.2:4000/api`
- Local (iOS simulator): `http://localhost:4000/api`
- Production: `https://pickabuuu.com/api`

## Layout
- `backend/`  — Node/Express + MySQL API (shared)
- `frontend/` — React + Vite web app
- `mobile/`   — this Flutter app
