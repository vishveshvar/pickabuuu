// Verifies SMTP config and sends a test verification email.
// Usage:  node scripts/test-email.js you@example.com
const path = require("path");
require("dotenv").config({ path: path.resolve(__dirname, "../.env") });
const nodemailer = require("nodemailer");

const to = process.argv[2];
if (!to) {
  console.error("Usage: node scripts/test-email.js <recipient@example.com>");
  process.exit(1);
}

const { SMTP_HOST, SMTP_USER, SMTP_PASS, SMTP_PORT, SMTP_SECURE, EMAIL_FROM } = process.env;
if (!SMTP_HOST || !SMTP_USER || !SMTP_PASS) {
  console.error("SMTP not configured. Set SMTP_HOST, SMTP_USER, SMTP_PASS in .env first.");
  process.exit(1);
}

const port = Number(SMTP_PORT) || 587;
const transporter = nodemailer.createTransport({
  host: SMTP_HOST,
  port,
  secure: SMTP_SECURE ? SMTP_SECURE === "true" : port === 465,
  auth: { user: SMTP_USER, pass: SMTP_PASS },
});

(async () => {
  console.log(`Verifying connection to ${SMTP_HOST}:${port} as ${SMTP_USER} ...`);
  await transporter.verify();
  console.log("SMTP connection OK. Sending test email...");
  const info = await transporter.sendMail({
    from: EMAIL_FROM || `Pickabuuu <${SMTP_USER}>`,
    to,
    subject: "Pickabuuu SMTP test ✓",
    html: "<p>If you can read this, your Pickabuuu SMTP configuration works.</p>",
  });
  console.log("Sent. messageId:", info.messageId);
})().catch((e) => {
  console.error("EMAIL TEST FAILED:", e.message);
  process.exit(1);
});
