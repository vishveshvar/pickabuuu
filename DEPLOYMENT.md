# Pickabuuu — Deployment (Hostinger VPS · Docker · GitHub Actions)

Production runs as Docker containers behind the host **Apache** reverse proxy.
CI (GitHub Actions) builds images, pushes them to **GHCR**, then SSHes to the VPS
to pull and restart.

```
Internet :443
   │  Apache (host, Certbot SSL)
   ├─ /api      → 127.0.0.1:4000  (backend container)
   ├─ /uploads  → 127.0.0.1:4000  (backend serves the uploads volume)
   └─ /         → 127.0.0.1:8080  (frontend container — nginx static)
                         │
            Docker:  backend ─ db (mysql8) ─ redis  + volumes (db_data, uploads)
```

**Redis** powers two things: (1) the SSE notification bus, so real-time updates
stay correct if you ever run more than one backend instance, and (2) a short-TTL
cache on hot public reads (e.g. the discover feed). Both degrade gracefully — if
Redis is absent the app runs single-instance with no cache.

The frontend calls the API at the **relative** path `/api`, so frontend and API
share one origin (no CORS) and the SSE stream works through Apache.

---

## What's in the repo

| Path | Purpose |
|---|---|
| `backend/Dockerfile` | Multi-stage Node build → runtime; runs migrations on start |
| `backend/docker-entrypoint.sh` | `migrate.js` then `node dist/index.js` |
| `backend/scripts/migrate.js` | Waits for DB, applies `schema.sql` + idempotent migrations |
| `frontend/Dockerfile` | Vite build → nginx static (`VITE_API_URL=/api`) |
| `frontend/nginx.conf` | SPA fallback + asset caching |
| `deploy/docker-compose.yml` | db + redis + backend + frontend, bound to 127.0.0.1 |
| `deploy/.env.production.example` | Template for the VPS `.env` |
| `deploy/apache/pickabuuu.conf` | Host Apache vhost (proxy + SSL + SSE) |
| `.github/workflows/deploy.yml` | Build → push GHCR → deploy over SSH |

---

## One-time VPS setup

1. **Install Docker + compose plugin**
   ```bash
   curl -fsSL https://get.docker.com | sh
   sudo usermod -aG docker $USER   # re-login after this
   docker compose version
   ```

2. **Deploy directory + env**
   ```bash
   sudo mkdir -p /opt/pickabuuu && sudo chown $USER /opt/pickabuuu
   cd /opt/pickabuuu
   # copy deploy/.env.production.example here as .env and fill in real values:
   nano .env
   ```
   Generate a real JWT secret: `openssl rand -hex 48`.
   Set `REGISTRY=ghcr.io/<your-github-username-lowercase>`.

3. **Apache reverse proxy**
   ```bash
   sudo a2enmod proxy proxy_http headers rewrite ssl
   sudo cp deploy/apache/pickabuuu.conf /etc/apache2/sites-available/pickabuuu.conf
   sudo a2ensite pickabuuu
   sudo systemctl reload apache2
   sudo certbot --apache -d pickabuuu.com -d www.pickabuuu.com
   ```

4. **SSH key for CI** — create a key the GitHub runner will use, add the public
   key to `~/.ssh/authorized_keys` on the VPS; keep the private key for secrets.

---

## GitHub setup

Add repository **Secrets** (Settings → Secrets and variables → Actions):

| Secret | Value |
|---|---|
| `VPS_HOST` | VPS IP / hostname |
| `VPS_USER` | SSH user (the one in the docker group) |
| `VPS_SSH_KEY` | Private SSH key (PEM) for that user |
| `GHCR_PAT` | A Personal Access Token with `read:packages` (used by the VPS to pull images) |

> `GITHUB_TOKEN` (auto) is used to **push** images during the build job.
> `GHCR_PAT` is used by the **VPS** to **pull** them. Alternatively, make the two
> GHCR packages public and the VPS login step becomes optional.

Push to `main` → the pipeline builds both images, pushes
`ghcr.io/<owner>/pickabuuu-backend` and `…-frontend` (tags `latest` + commit SHA),
then deploys.

---

## First deploy / manual deploy

On the VPS:
```bash
cd /opt/pickabuuu
echo "$GHCR_PAT" | docker login ghcr.io -u <github-user> --password-stdin
export REGISTRY=ghcr.io/<owner> TAG=latest
docker compose pull
docker compose up -d
docker compose logs -f backend   # watch migrations run
```

Migrations run automatically on backend start (`migrate.js` is idempotent), so a
fresh DB volume is fully built on first boot and existing DBs are upgraded in place.

---

## Operations

- **Logs:** `docker compose logs -f backend`
- **Restart:** `docker compose restart backend`
- **Rollback:** `export TAG=<previous-sha> && docker compose up -d`
- **DB backup:** `docker compose exec db mysqldump -u root -p"$DB_ROOT_PASS" "$DB_NAME" > backup.sql`
- **Uploads** persist in the `uploads` volume; **DB** in `db_data`. Back both up.

---

## Notes & caveats

- **SSE / real-time notifications:** now fan out over a **Redis** pub/sub bus, so a
  notification created on any backend instance reaches the user's open tab on every
  instance. The compose still runs **one** backend by default. To actually run
  multiple backends behind Apache you'd replace the single `127.0.0.1:4000` host
  port with Apache load-balancing (`mod_proxy_balancer`) across the replicas —
  ask when you reach that scale; the SSE layer is already ready for it.
- **Uploads** are proxied through the backend. For heavy image traffic you can
  later point Apache's `/uploads` at the volume directory via `Alias` instead of
  proxying.
- **Secrets** live only in `/opt/pickabuuu/.env` on the VPS and in GitHub Secrets —
  never in git (the repo `.gitignore` already excludes `.env*`).
- **`SUPER_ADMIN_EMAIL`** and SMTP must be set for admin access and email to work.
