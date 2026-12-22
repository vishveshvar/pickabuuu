# Ops — keep the VPS healthy

One-time setup on the VPS after the stack is running.

## 1. Cap Docker log size (prevents disk-full from chatty logs)
```bash
sudo cp deploy/ops/docker-daemon.json /etc/docker/daemon.json
sudo systemctl restart docker
docker compose up -d   # bring the stack back
```
(Apache logs are rotated by Ubuntu's default logrotate; nothing extra needed.)

## 2. Daily database backup (keeps 14 days)
```bash
cp deploy/ops/backup-db.sh /opt/pickabuuu/backup-db.sh
chmod +x /opt/pickabuuu/backup-db.sh
crontab -e
# add:
15 2 * * *  /opt/pickabuuu/backup-db.sh >> /var/log/pickabuuu-backup.log 2>&1
```
Backups land in `/opt/pickabuuu/backups/`. Test a restore once:
```bash
gunzip < backups/pickabuuu-<stamp>.sql.gz | docker compose exec -T db mysql -uroot -p"$DB_ROOT_PASS" "$DB_NAME"
```

## 3. Weekly DB cleanup (prunes page_views / email_log / read notifications)
```bash
crontab -e
# add:
0 3 * * 0  cd /opt/pickabuuu && docker compose exec -T backend node scripts/cleanup.js >> /var/log/pickabuuu-cleanup.log 2>&1
```

## 4. Disk alert (only early-warning you need on a dedicated box)
```bash
crontab -e
# add — emails root if the root fs exceeds 80%:
0 * * * *  df -h / | awk 'NR==2 && int($5)>80 {print "Pickabuuu VPS disk at "$5}' | grep . && echo "check /opt/pickabuuu/backups and docker images"
```

## MySQL binlog (optional)
If you don't need point-in-time recovery, cap binlog retention to avoid slow growth — add to the db service command or a my.cnf: `--binlog-expire-logs-seconds=604800` (7 days).
