#!/bin/sh
# Daily MySQL backup for the Pickabuuu stack. Keeps the last 14 days.
# Install on the VPS (run from /opt/pickabuuu):
#   sudo cp deploy/ops/backup-db.sh /opt/pickabuuu/backup-db.sh && chmod +x /opt/pickabuuu/backup-db.sh
#   crontab -e  →  15 2 * * *  /opt/pickabuuu/backup-db.sh >> /var/log/pickabuuu-backup.log 2>&1
set -e

cd "$(dirname "$0")"
set -a; . ./.env; set +a   # load DB_NAME / DB_ROOT_PASS from the compose .env

BACKUP_DIR=/opt/pickabuuu/backups
RETAIN_DAYS=14
STAMP=$(date +%Y%m%d-%H%M%S)

mkdir -p "$BACKUP_DIR"

# Dump from inside the db container; gzip on the host.
docker compose exec -T db mysqldump \
  -u root -p"$DB_ROOT_PASS" \
  --single-transaction --quick --routines --triggers \
  "$DB_NAME" | gzip > "$BACKUP_DIR/pickabuuu-$STAMP.sql.gz"

echo "[backup] wrote $BACKUP_DIR/pickabuuu-$STAMP.sql.gz"

# Prune old backups.
find "$BACKUP_DIR" -name 'pickabuuu-*.sql.gz' -mtime +$RETAIN_DAYS -delete
echo "[backup] pruned backups older than $RETAIN_DAYS days"
