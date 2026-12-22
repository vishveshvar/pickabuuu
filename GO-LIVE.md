# Pickabuuu — Go-Live Checklist

Run top to bottom on launch day. Each step has the exact command and a ✅ check.
See [DEPLOYMENT.md](DEPLOYMENT.md) for architecture and [deploy/ops/README.md](deploy/ops/README.md) for ongoing maintenance.

---

## A. Before you touch the server (local / GitHub)

### A1. Put the code on GitHub
```bash
cd /path/to/Pickabuuu
git add -A
git commit -m "Production-ready: docker, CI/CD, notifications, email"
git branch -M main
git remote add origin git@github.com:<you>/pickabuuu.git   # skip if already added
git push -u origin main
```
✅ Repo is on GitHub, `main` branch pushed.

### A2. Add GitHub Actions secrets
GitHub → repo → **Settings → Secrets and variables → Actions → New repository secret**:

| Secret | Value |
|---|---|
| `VPS_HOST` | your VPS IP / hostname |
| `VPS_USER` | SSH user (will be in the docker group) |
| `VPS_SSH_KEY` | the **private** SSH key (PEM) for that user |
| `GHCR_PAT` | GitHub PAT with **`read:packages`** scope (VPS uses it to pull images) |

✅ All four secrets saved.

---

## B. VPS one-time setup

SSH into the VPS as your deploy user.

### B1. Install Docker
```bash
curl -fsSL https://get.docker.com | sh
sudo usermod -aG docker $USER
# log out and back in, then verify:
docker compose version
```
✅ `docker compose version` prints a version.

### B2. Create the deploy dir + env
```bash
sudo mkdir -p /opt/pickabuuu && sudo chown $USER /opt/pickabuuu
cd /opt/pickabuuu
# copy deploy/.env.production.example here as .env, then edit:
nano .env
```
Fill **every** value. Critical ones:
```bash
# Generate a brand-new secret — do NOT reuse the dev value:
openssl rand -hex 48        # paste into JWT_SECRET
```
- `REGISTRY=ghcr.io/<your-github-username-lowercase>`
- `DB_PASS`, `DB_ROOT_PASS` — strong, unique
- `FRONTEND_URL=https://pickabuuu.com`, `UPLOAD_BASE_URL=https://pickabuuu.com/uploads`
- `SMTP_*` + `EMAIL_FROM` (Gmail to start; SES/Postmark recommended — see step D2)
- `ANTHROPIC_API_KEY` (real key, or AI gift suggestions will error)

✅ `/opt/pickabuuu/.env` complete, `JWT_SECRET` is freshly generated.

### B3. Docker log caps (prevents disk-full)
```bash
sudo cp ~/pickabuuu-repo/deploy/ops/docker-daemon.json /etc/docker/daemon.json
sudo systemctl restart docker
```
✅ `/etc/docker/daemon.json` in place.

### B4. Apache reverse proxy + SSL
```bash
sudo a2enmod proxy proxy_http headers rewrite ssl
sudo cp ~/pickabuuu-repo/deploy/apache/pickabuuu.conf /etc/apache2/sites-available/pickabuuu.conf
sudo a2ensite pickabuuu
sudo systemctl reload apache2
sudo certbot --apache -d pickabuuu.com -d www.pickabuuu.com
```
✅ Certbot issued the cert; the `:443` vhost has real cert paths.

> **DNS:** make sure `pickabuuu.com` (and `www`) A-records point at the VPS IP **before** running certbot.

---

## C. First deploy

### C1. Trigger CI (push or re-run)
Pushing to `main` (step A1) already kicked off the pipeline. Watch it:
GitHub → **Actions** → the latest run → it builds both images, pushes to GHCR, then SSHes to the VPS and runs `docker compose pull && up -d`.

✅ The Actions run is green (build + deploy jobs).

### C2. Confirm the stack on the VPS
```bash
cd /opt/pickabuuu
docker compose ps                  # db, redis, backend, frontend all "Up"/healthy
docker compose logs -f backend     # watch migrations run, then "API running on port 4000"
```
✅ All four services up; backend logs show migrations complete + listening.

> If `docker compose pull` can't auth, log in once: `echo <GHCR_PAT> | docker login ghcr.io -u <you> --password-stdin`

---

## D. Smoke test (real browser)

### D1. Core flow on https://pickabuuu.com
- [ ] Sign up → **verification email arrives** (check spam too)
- [ ] Click the link → email verified → sign in works
- [ ] Create a wishlist (consumes a credit, no 500)
- [ ] Add an item; open the public `/w/<slug>` link in another browser
- [ ] Commit to a gift as a guest → owner gets **email + the bell updates in real time**
- [ ] Profile → **Email notifications** toggles save
- [ ] An email's **Unsubscribe** link → confirmation page → POST opts out

✅ All boxes checked.

### D2. (Recommended) Production email
Gmail caps ~500/day and lands in spam. Switch `SMTP_*` to **SES or Postmark** and add DNS:
- **SPF**: `TXT @ "v=spf1 include:amazonses.com ~all"` (or `include:spf.mtasv.net` for Postmark)
- **DKIM**: the CNAMEs the provider gives you
- **DMARC**: `TXT _dmarc "v=DMARC1; p=quarantine; rua=mailto:dmarc@pickabuuu.com"`

Then `docker compose up -d` to reload. ✅ A test email lands in the inbox (not spam).

---

## E. Safety nets (do the same day)

### E1. Daily DB backup
```bash
cp ~/pickabuuu-repo/deploy/ops/backup-db.sh /opt/pickabuuu/backup-db.sh
chmod +x /opt/pickabuuu/backup-db.sh
crontab -e
# add:
15 2 * * *  /opt/pickabuuu/backup-db.sh >> /var/log/pickabuuu-backup.log 2>&1
```
Then test it once: `bash /opt/pickabuuu/backup-db.sh` → a `.sql.gz` appears in `/opt/pickabuuu/backups/`.
✅ Backup runs and produces a file.

### E2. Weekly cleanup + disk alert
```bash
crontab -e
# add:
0 3 * * 0  cd /opt/pickabuuu && docker compose exec -T backend node scripts/cleanup.js >> /var/log/pickabuuu-cleanup.log 2>&1
0 * * * *  df -h / | awk 'NR==2 && int($5)>80 {print "Pickabuuu disk at "$5}'
```
✅ Cron entries saved.

---

## F. Routine deploys (after go-live)

Just push to `main` — CI builds, pushes, and redeploys automatically. To roll back:
```bash
cd /opt/pickabuuu
export REGISTRY=ghcr.io/<you> TAG=<previous-commit-sha>
docker compose pull && docker compose up -d
```

---

## Known limitations to accept at launch (not blockers)
- **Payments not wired** (Razorpay) — credit purchases show a toast, don't charge. Fine if launching free.
- **Single backend instance** — real-time is Redis-ready but the compose runs one backend; scaling needs an Apache load-balancer change (ask when needed).
- **Uploads on local disk** — fine on 50 GB; move to S3/R2 + CDN later if image volume grows.

---

## One-line status

> Code is production-ready and verified (builds green, migrations idempotent, fixes smoke-tested). Remaining work is purely the steps above: **GitHub push + secrets → VPS Docker/Apache/SSL → fresh JWT secret in VPS .env → push to deploy → browser smoke test → backups.**
