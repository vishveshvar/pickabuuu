// Prunes high-churn rows so the DB stays small. Idempotent; safe to run daily.
// Run inside the backend container:  docker compose exec backend node scripts/cleanup.js
// Or wire a cron on the host:        0 3 * * *  docker compose exec -T backend node scripts/cleanup.js
const path = require("path");
require("dotenv").config({ path: path.resolve(__dirname, "../.env") });
const mysql = require("mysql2/promise");

// Retention windows (days).
const PAGE_VIEWS_DAYS = 180;
const EMAIL_LOG_DAYS = 90;
const READ_NOTIFS_DAYS = 90;

(async () => {
  const c = await mysql.createConnection({
    host: process.env.DB_HOST, port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER, password: process.env.DB_PASS, database: process.env.DB_NAME,
  });

  async function prune(label, sql, days) {
    try {
      const [r] = await c.query(sql, [days]);
      console.log(`[cleanup] ${label}: removed ${r.affectedRows} rows (older than ${days}d)`);
    } catch (e) {
      // Table may not exist on older deployments — don't abort the rest.
      console.warn(`[cleanup] ${label}: skipped (${e.code || e.message})`);
    }
  }

  await prune("page_views", "DELETE FROM page_views WHERE created_at < (NOW() - INTERVAL ? DAY)", PAGE_VIEWS_DAYS);
  await prune("email_log", "DELETE FROM email_log WHERE created_at < (NOW() - INTERVAL ? DAY)", EMAIL_LOG_DAYS);
  await prune("notifications (read)", "DELETE FROM notifications WHERE is_read = 1 AND created_at < (NOW() - INTERVAL ? DAY)", READ_NOTIFS_DAYS);

  await c.end();
  console.log("[cleanup] done.");
})().catch((e) => { console.error("[cleanup] FAILED:", e.message); process.exit(1); });
