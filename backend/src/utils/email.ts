import nodemailer, { Transporter } from "nodemailer";
import db from "../db";
import { emailAllowed, isEssential, makeUnsubToken } from "./emailPrefs";

const FROM = process.env.EMAIL_FROM || "Pickabuuu <hello@pickabuuu.com>";
const BASE_URL = process.env.FRONTEND_URL || "http://localhost:8080";
const MAX_ATTEMPTS = 3;

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function logEmail(
  type: string, recipient: string, subject: string,
  status: "sent" | "failed" | "skipped", error: string | null, attempts: number
): Promise<void> {
  try {
    await db.query(
      "INSERT INTO email_log (recipient, type, subject, status, error, attempts) VALUES (?, ?, ?, ?, ?, ?)",
      [recipient, type, subject.slice(0, 255), status, error ? error.slice(0, 1000) : null, attempts]
    );
  } catch (e) {
    console.error("[email] failed to write email_log:", (e as Error).message);
  }
}

/**
 * Resilient send: respects user opt-outs, retries transient failures with
 * backoff, appends an unsubscribe link to non-essential mail, and records every
 * outcome in email_log. Returns true only if the message was accepted by SMTP.
 */
export async function sendEmail(opts: { to: string; subject: string; html: string; type: string }): Promise<boolean> {
  const transport = getTransport();
  if (!transport) {
    console.warn(`[email] SMTP not configured — skipping ${opts.type} to ${opts.to}`);
    await logEmail(opts.type, opts.to, opts.subject, "skipped", "SMTP not configured", 0);
    return false;
  }

  if (!(await emailAllowed(opts.to, opts.type))) {
    console.log(`[email] ${opts.to} opted out of ${opts.type} — skipping`);
    await logEmail(opts.type, opts.to, opts.subject, "skipped", "recipient opted out", 0);
    return false;
  }

  let html = opts.html;
  if (!isEssential(opts.type)) {
    const link = `${BASE_URL}/api/notifications/unsubscribe?token=${makeUnsubToken(opts.to)}`;
    html = html.replace(
      "<!--UNSUBSCRIBE_LINK-->",
      `<p style="margin:8px 0 0;font-size:11px;color:#b09080;font-family:Arial,sans-serif;">` +
      `<a href="${link}" style="color:#9c7060;text-decoration:underline;">Unsubscribe</a> from these emails.</p>`
    );
  }

  let lastErr = "";
  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    try {
      await transport.sendMail({ from: FROM, to: opts.to, subject: opts.subject, html });
      await logEmail(opts.type, opts.to, opts.subject, "sent", null, attempt);
      return true;
    } catch (e: any) {
      lastErr = e?.message || String(e);
      console.error(`[email] ${opts.type} → ${opts.to} attempt ${attempt}/${MAX_ATTEMPTS} failed: ${lastErr}`);
      if (attempt < MAX_ATTEMPTS) await sleep(attempt * 1500);
    }
  }
  await logEmail(opts.type, opts.to, opts.subject, "failed", lastErr, MAX_ATTEMPTS);
  return false;
}

// Lazily-built singleton SMTP transport.
let transporter: Transporter | null = null;

function getTransport(): Transporter | null {
  // Require at minimum a host + credentials, otherwise email is disabled.
  if (!process.env.SMTP_HOST || !process.env.SMTP_USER || !process.env.SMTP_PASS) {
    return null;
  }
  if (!transporter) {
    const port = Number(process.env.SMTP_PORT) || 587;
    transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port,
      // Port 465 = implicit TLS; 587/25 = STARTTLS. Override with SMTP_SECURE=true/false.
      secure: process.env.SMTP_SECURE
        ? process.env.SMTP_SECURE === "true"
        : port === 465,
      auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
    });
  }
  return transporter;
}

// ── Shared layout ─────────────────────────────────────────────────────────────

export function layout(body: string): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<title>Pickabuuu</title>
</head>
<body style="margin:0;padding:0;background:#f5efe6;font-family:Georgia,'Times New Roman',serif;color:#3d1018;min-height:100vh;">
<table width="100%" cellpadding="0" cellspacing="0" style="background:#f5efe6;padding:40px 16px;margin:auto;">
  <tr><td align="center">
    <table width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;">

      <!-- Header -->
      <tr><td style="background:#5c1220;padding:28px 36px;text-align:center;">
        <div style="margin:0 auto; max-width:200px;">
          <img src="https://pickabuuu.com/Colored_white.png" width="180" height="47" alt="Pickabuuu" style="display:block; margin:0 auto; width:180px; height:auto; max-width:180px; border:0; outline:none; text-decoration:none;" />
        </div>
        <p style="margin:6px 0 0;font-size:11px;letter-spacing:0.28em;text-transform:uppercase;color:#c9976a;font-family:Arial,sans-serif;">
          Gifting · Gracefully
        </p>
      </td></tr>

      <!-- Gold line -->
      <tr><td style="height:3px;background:linear-gradient(90deg,#5c1220,#c9976a,#5c1220);"></td></tr>

      <!-- Body -->
      <tr><td style="background:#fffdf9;padding:36px 36px 28px;text-align:center;">
        ${body}
      </td></tr>

      <!-- Footer -->
      <tr><td style="padding:20px 36px;text-align:center;">
        <p style="margin:0;font-size:11px;letter-spacing:0.2em;text-transform:uppercase;color:#9c7060;font-family:Arial,sans-serif;">
          © ${new Date().getFullYear()} Pickabuuu · Crafted in India
        </p>
        <p style="margin:8px 0 0;font-size:11px;color:#b09080;font-family:Arial,sans-serif;">
          <a href="${BASE_URL}" style="color:#9c7060;text-decoration:none;">pickabuuu.com</a>
          &nbsp;·&nbsp;
          <a href="${BASE_URL}/privacy" style="color:#9c7060;text-decoration:none;">Privacy</a>
        </p>
        <!--UNSUBSCRIBE_LINK-->
      </td></tr>

    </table>
  </td></tr>
</table>
</body>
</html>`;
}

export function btn(text: string, href: string): string {
  return `<a href="${href}" style="display:inline-block;margin-top:20px;padding:12px 28px;background:#5c1220;color:#f5efe6;font-family:Arial,sans-serif;font-size:11px;letter-spacing:0.22em;text-transform:uppercase;text-decoration:none;border-radius:2px;">${text}</a>`;
}

export function heading(text: string): string {
  return `<h1 style="margin:0 0 16px;font-family:Georgia,serif;font-size:26px;font-weight:400;color:#3d1018;line-height:1.2;">${text}</h1>`;
}

export function para(text: string): string {
  return `<p style="margin:0 0 14px;font-size:15px;line-height:1.8;color:#5a3030;font-family:Arial,sans-serif;font-weight:300;">${text}</p>`;
}

export function gold_rule(): string {
  return `<div style="margin:24px 0;text-align:center;"><span style="display:inline-block;width:80px;height:1px;background:linear-gradient(90deg,transparent,#c9976a,transparent);vertical-align:middle;"></span>&nbsp;<span style="color:#c9976a;font-size:10px;">◆</span>&nbsp;<span style="display:inline-block;width:80px;height:1px;background:linear-gradient(90deg,#c9976a,transparent);vertical-align:middle;"></span></div>`;
}

function item_card(name: string, price?: number): string {
  const priceStr = price ? `<span style="color:#c9976a;font-size:13px;font-family:Arial,sans-serif;">₹${price.toLocaleString("en-IN")}</span>` : "";
  return `<div style="margin:16px 0;padding:14px 16px;border:1px solid #e8d8c0;background:#fdf8f2;border-radius:2px;">
    <p style="margin:0;font-family:Georgia,serif;font-size:16px;color:#3d1018;">${name}</p>
    ${priceStr}
  </div>`;
}

// ── Email senders ─────────────────────────────────────────────────────────────

export async function sendVerificationEmail(to: string, name: string, token: string) {
  const link = `${BASE_URL}/verify-email?token=${token}`;
  const body = `
    ${heading(`Verify your email, ${name.split(" ")[0]}.`)}
    ${para("You're almost there. Click below to confirm your email address and activate your Pickabuuu account.")}
    ${gold_rule()}
    ${para("This link expires in 24 hours. If you didn't sign up, you can safely ignore this email.")}
    ${btn("Verify Email Address", link)}
  `;
  await sendEmail({ to, subject: "Verify your Pickabuuu account", html: layout(body), type: "verification" });
}

export async function sendPasswordResetEmail(to: string, name: string, token: string) {
  const link = `${BASE_URL}/reset-password?token=${token}`;
  const body = `
    ${heading("Reset your password.")}
    ${para(`Hello ${name.split(" ")[0]}, we received a request to reset the password for your Pickabuuu account.`)}
    ${gold_rule()}
    ${para("Click below to choose a new password. This link expires in 1 hour.")}
    ${btn("Reset My Password", link)}
    ${gold_rule()}
    ${para("If you did not request a password reset, please ignore this email. Your account is safe.")}
  `;
  await sendEmail({ to, subject: "Reset your Pickabuuu password", html: layout(body), type: "password_reset" });
}

export async function sendWelcomeEmail(to: string, name: string) {
  const body = `
    ${heading(`Welcome to Pickabuuu, ${name.split(" ")[0]}.`)}
    ${para("Your wishlist is ready to be crafted. Begin with an occasion that matters — a birthday, a wedding, a new home — and share it only with those you trust.")}
    ${gold_rule()}
    ${para("We built Pickabuuu for the celebrations that deserve better than a generic gift. We are glad you are here.")}
    ${btn("Begin Your Wishlist", `${BASE_URL}/create`)}
  `;
  await sendEmail({ to, subject: "Welcome to Pickabuuu", html: layout(body), type: "welcome" });
}

export async function sendCommitmentAlert(opts: {

  ownerEmail: string;
  ownerName: string;
  gifterName: string;
  itemName: string;
  itemPrice?: number;
  pledgeAmount?: number;
  wishlistTitle: string;
  wishlistSlug: string;
  revealName: boolean;
  giftMessage?: string;
}) {
  const gifterDisplay = opts.revealName ? opts.gifterName : "Someone special";
  const amountLine = opts.pledgeAmount
    ? `<p style="margin:4px 0 0;font-size:13px;color:#c9976a;font-family:Arial,sans-serif;">Pledged ₹${opts.pledgeAmount.toLocaleString("en-IN")}</p>`
    : "";
  const messageLine = opts.giftMessage
    ? `${gold_rule()}${para(`"${opts.giftMessage}"`)}`
    : "";

  const body = `
    ${heading("A gift is on its way.")}
    ${para(`<strong>${gifterDisplay}</strong> has committed to gifting you something from your wishlist for <em>${opts.wishlistTitle}</em>.`)}
    ${item_card(opts.itemName, opts.itemPrice)}
    ${amountLine}
    ${messageLine}
    ${gold_rule()}
    ${para("View your full wishlist to see all commitments and send a thank-you when the gift arrives.")}
    ${btn("View My Wishlist", `${BASE_URL}/w/${opts.wishlistSlug}`)}
  `;

  await sendEmail({
    to: opts.ownerEmail,
    subject: `${gifterDisplay} is gifting you something ✦`,
    html: layout(body),
    type: "commitment_alert",
  });
}


export async function sendCheerReceivedEmail(opts: {
  ownerEmail: string;
  ownerName: string;
  guestName: string;
  message: string;
  wishlistTitle: string;
  wishlistSlug: string;
}) {
  const body = `
    ${heading("You received a Cheer!")}
    ${para(`<strong>${opts.guestName}</strong> sent you a message for <em>${opts.wishlistTitle}</em>.`)}
    ${gold_rule()}
    ${para(`"${opts.message}"`)}
    ${gold_rule()}
    ${para("View your wishlist to see all cheers.")}
    ${btn("View My Wishlist", `${BASE_URL}/w/${opts.wishlistSlug}`)}
  `;

  await sendEmail({
    to: opts.ownerEmail,
    subject: `${opts.guestName} sent you a cheer ✦`,
    html: layout(body),
    type: "cheer_alert",
  });
}

// Confirmation to the OWNER right after they create a wishlist.
export async function sendWishlistCreatedEmail(opts: {
  ownerEmail: string;
  ownerName: string;
  eventTitle: string;
  eventDate?: string;
  wishlistSlug: string;
  wishlistId: string;
}) {
  const dateLine = opts.eventDate
    ? para(`Event date: <strong>${new Date(opts.eventDate).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })}</strong>`)
    : "";
  const shareUrl = `${BASE_URL}/w/${opts.wishlistSlug}`;
  const body = `
    ${heading("Your wishlist is live.")}
    ${para(`Hi ${opts.ownerName}, your <em>${opts.eventTitle}</em> wishlist is ready.`)}
    ${dateLine}
    ${gold_rule()}
    ${para("Share this link so friends and family can pick a gift you'll love:")}
    ${para(`<a href="${shareUrl}" style="color:#c9976a;word-break:break-all;">${shareUrl}</a>`)}
    ${para("Add a few items first so your guests have plenty to choose from.")}
    ${btn("Add Items to Your Wishlist", `${BASE_URL}/dashboard/list/${opts.wishlistId}`)}
  `;
  await sendEmail({
    to: opts.ownerEmail,
    subject: "Your Pickabuuu wishlist is live ✦",
    html: layout(body),
    type: "wishlist_created",
  });
}

// Confirmation to the GIFTER right after they commit (guest or logged-in).
export async function sendGifterConfirmationEmail(opts: {
  gifterEmail: string;
  gifterName: string;
  ownerName: string;
  itemName: string;
  itemPrice?: number;
  pledgeAmount?: number;
  eventTitle: string;
  eventDate?: string;
  revealName: boolean;
  wishlistSlug: string;
  cancelToken?: string;
  shippingAddress?: string;
}) {
  const dateLine = opts.eventDate
    ? ` on ${new Date(opts.eventDate).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })}`
    : "";
  const amountLine = opts.pledgeAmount
    ? `<p style="margin:4px 0 0;font-size:13px;color:#c9976a;font-family:Arial,sans-serif;">Your pledge: ₹${opts.pledgeAmount.toLocaleString("en-IN")}</p>`
    : "";
  const privacyLine = opts.revealName
    ? para(`${opts.ownerName} will see this gift is from you.`)
    : para(`You chose to stay anonymous — you'll appear as "Someone special".`);

  const addressBlock = opts.shippingAddress
    ? `<div style="background-color:#f9f7f5;border:1px solid #e8decb;border-radius:8px;padding:16px;margin:18px 0;text-align:left;">
         <p style="margin:0 0 6px;font-size:11px;font-weight:bold;letter-spacing:0.1em;text-transform:uppercase;color:#5c1220;">Host's Delivery Address:</p>
         <p style="margin:0;font-size:14px;line-height:1.5;color:#333;white-space:pre-wrap;font-family:Arial,sans-serif;">${opts.shippingAddress}</p>
       </div>`
    : "";

  const body = `
    ${heading("Your gift is confirmed.")}
    ${para(`Dear ${opts.gifterName},`)}
    ${para(`Thank you! You've committed to gifting the following for ${opts.ownerName}'s <em>${opts.eventTitle}</em>${dateLine}:`)}
    ${item_card(opts.itemName, opts.itemPrice)}
    ${amountLine}
    ${addressBlock}
    ${privacyLine}
    ${gold_rule()}
    ${para("You can revisit the wishlist anytime. If the host marks your gift as received, they may send you a thank-you.")}
    ${btn("View the Wishlist", `${BASE_URL}/w/${opts.wishlistSlug}`)}
    ${opts.cancelToken
      ? `<p style="margin:18px 0 0;font-size:12px;color:#9c7060;font-family:Arial,sans-serif;text-align:center;">Changed your mind? <a href="${BASE_URL}/api/commitments/cancel?token=${opts.cancelToken}" style="color:#9c7060;">Cancel this gift</a>.</p>`
      : ""}
  `;

  await sendEmail({
    to: opts.gifterEmail,
    subject: `Your gift is confirmed — ${opts.itemName} ✦`,
    html: layout(body),
    type: "gifter_confirmation",
  });
}

export async function sendResendCancelLinksEmail(opts: {
  gifterEmail: string;
  ownerName: string;
  eventTitle: string;
  wishlistSlug: string;
  commitments: {
    itemName: string;
    cancelToken: string;
  }[];
}) {
  const linksHtml = opts.commitments.map(c => 
    `<p style="margin:8px 0;font-size:14px;color:#333;font-family:Arial,sans-serif;">
       <strong>${c.itemName}</strong>: 
       <a href="${BASE_URL}/api/commitments/cancel?token=${c.cancelToken}" style="color:#9c7060;">Cancel this gift</a>
     </p>`
  ).join("");

  const body = `
    ${heading("Your Gift Cancellation Links")}
    ${para(`Here are the cancellation links for the gifts you committed to for ${opts.ownerName}'s <em>${opts.eventTitle}</em>:`)}
    <div style="background-color:#f9f7f5;padding:16px;border-radius:12px;margin:24px 0;">
      ${linksHtml}
    </div>
    ${gold_rule()}
    ${para("If you cancel a gift, it will become available for others to choose on the wishlist.")}
    ${btn("View the Wishlist", `${BASE_URL}/w/${opts.wishlistSlug}`)}
  `;

  await sendEmail({
    to: opts.gifterEmail,
    subject: `Your Cancel Links — ${opts.eventTitle} ✦`,
    html: layout(body),
    type: "gifter_confirmation",
  });
}

export async function sendThankYouEmail(opts: {
  gifterEmail: string;
  gifterName: string;
  ownerName: string;
  itemName: string;
  thankYouMessage: string;
  wishlistSlug: string;
}) {
  const body = `
    ${heading(`A note from ${opts.ownerName}.`)}
    ${para(`Dear ${opts.gifterName},`)}
    ${gold_rule()}
    ${para(`"${opts.thankYouMessage}"`)}
    ${gold_rule()}
    ${para(`This is a personal thank-you for your gift of <strong>${opts.itemName}</strong>. It was received with warmth and gratitude.`)}
    ${btn("View the Wishlist", `${BASE_URL}/w/${opts.wishlistSlug}`)}
  `;

  await sendEmail({
    to: opts.gifterEmail,
    subject: `A thank-you from ${opts.ownerName} ✦`,
    html: layout(body),
    type: "thank_you",
  });
}

export async function sendClosingReminderEmail(opts: {
  ownerEmail: string;
  ownerName: string;
  wishlistTitle: string;
  wishlistSlug: string;
  closingDate: string;
  commitmentCount: number;
}) {
  const closing = new Date(opts.closingDate).toLocaleDateString("en-IN", {
    day: "numeric", month: "long", year: "numeric",
  });
  const commitLine = opts.commitmentCount > 0
    ? para(`So far, <strong>${opts.commitmentCount} ${opts.commitmentCount === 1 ? "person has" : "people have"}</strong> committed to gifting you from this list.`)
    : para("No commitments yet — there is still time to share the link with your loved ones.");

  const body = `
    ${heading("Your wishlist closes in 3 days.")}
    ${para(`Your wishlist <em>${opts.wishlistTitle}</em> closes on <strong>${closing}</strong>.`)}
    ${commitLine}
    ${gold_rule()}
    ${para("After closing, gifters will no longer be able to commit to items. Make sure you have shared your list with everyone who matters.")}
    ${btn("View My Wishlist", `${BASE_URL}/w/${opts.wishlistSlug}`)}
  `;

  await sendEmail({
    to: opts.ownerEmail,
    subject: `Your wishlist closes in 3 days — ${opts.wishlistTitle}`,
    html: layout(body),
    type: "closing_reminder",
  });
}

export async function sendGifterEventReminderEmail(opts: {
  gifterEmail: string;
  gifterName: string;
  wishlistTitle: string;
  wishlistSlug: string;
  eventDate: string;
}) {
  const eventDate = new Date(opts.eventDate).toLocaleDateString("en-IN", {
    day: "numeric", month: "long", year: "numeric",
  });

  const body = `
    ${heading(`Just a reminder! ${opts.wishlistTitle} is 7 days away.`)}
    ${para(`Dear ${opts.gifterName},`)}
    ${para(`This is a friendly reminder that the event for <em>${opts.wishlistTitle}</em> is coming up on <strong>${eventDate}</strong>.`)}
    ${para("Don't forget about the gifts you've committed to! We wanted to remind you ahead of time so you can prepare.")}
    ${gold_rule()}
    ${btn("View the Wishlist", `${BASE_URL}/w/${opts.wishlistSlug}`)}
  `;

  await sendEmail({
    to: opts.gifterEmail,
    subject: `Reminder: ${opts.wishlistTitle} is coming up in 7 days! ✦`,
    html: layout(body),
    type: "event_reminder",
  });
}

export async function sendCustomGifterReminderEmail(opts: {
  gifterEmail: string;
  gifterName: string;
  wishlistTitle: string;
  wishlistSlug: string;
  itemName: string;
}) {
  const body = `
    ${heading(`Here is your custom reminder for ${opts.wishlistTitle}.`)}
    ${para(`Dear ${opts.gifterName},`)}
    ${para(`You asked us to remind you about the gift you committed to: <strong>${opts.itemName}</strong>.`)}
    ${para("Don't forget to purchase it in time for the event!")}
    ${gold_rule()}
    ${btn("View the Wishlist", `${BASE_URL}/w/${opts.wishlistSlug}`)}
  `;

  await sendEmail({
    to: opts.gifterEmail,
    subject: `Your reminder for ${opts.wishlistTitle} ✦`,
    html: layout(body),
    type: "event_reminder",
  });
}

export async function sendAdminInviteEmail(email: string, role: string, token: string) {
  const link = `${BASE_URL}/auth?admin_invite_token=${token}`;
  
  const roleName = role === "super_admin" ? "Super Admin" : role === "moderator" ? "Moderator" : "Support";

  const body = `
    ${heading("You've been invited to join the Pickabuuu Team!")}
    ${para(`You have been invited to join the admin team on Pickabuuu with the role of <strong>${roleName}</strong>.`)}
    ${para("As an admin, you will be able to access the admin panel and help manage the platform.")}
    ${gold_rule()}
    ${btn("Accept Invitation", link)}
    ${para("If you don't have an account yet, you can create one after clicking the link. Make sure to use this email address.")}
  `;

  await sendEmail({
    to: email,
    subject: "Pickabuuu Admin Invitation",
    html: layout(body),
    type: "admin_invite",
  });
}

export async function sendVendorRejectedEmail(opts: {
  to: string;
  contactName: string;
  businessName: string;
}) {
  const body = `
    ${heading("Update on your Pickabuuu Vendor Application")}
    ${para(`Hi ${opts.contactName || "there"},`)}
    ${para(`Thank you for your interest in joining the Pickabuuu vendor directory with <strong>${opts.businessName}</strong>.`)}
    ${gold_rule()}
    ${para("After reviewing your application, we regret to inform you that we are unable to approve your registration at this time.")}
    ${para("If you have any questions or feel this was in error, please reply to this email.")}
  `;

  await sendEmail({
    to: opts.to,
    subject: "Update on your Pickabuuu Vendor Application",
    html: layout(body),
    type: "vendor_rejected",
  });
}

export async function sendVendorRegisteredEmail(opts: {
  to: string;
  contactName: string;
  businessName: string;
}) {
  const body = `
    ${heading("Registration Received - Pickabuuu")}
    ${para(`Hi ${opts.contactName.split(" ")[0]},`)}
    ${para(`Thank you for registering <strong>${opts.businessName}</strong> on Pickabuuu!`)}
    ${gold_rule()}
    ${para("We have received your registration details and our team will review it within 48 hours. Once approved, your business will be live on our platform.")}
  `;

  await sendEmail({
    to: opts.to,
    subject: "Registration Received - Pickabuuu",
    html: layout(body),
    type: "vendor_registration",
  });
}

export async function sendVendorApprovedEmail(opts: {
  to: string;
  contactName: string;
  businessName: string;
}) {
  const body = `
    ${heading("You're live on Pickabuuu 🎉")}
    ${para(`Hi ${opts.contactName || "there"},`)}
    ${para(`Great news — <strong>${opts.businessName}</strong> has been approved and is now listed on the Pickabuuu vendor directory.`)}
    ${gold_rule()}
    ${para("Customers browsing your category and city can now find you and request your contact details, which we'll deliver to them directly. Keep your WhatsApp handy!")}
    ${para("Manage your listing and see every customer request in your vendor dashboard:")}
    <div style="text-align:center;">${btn("Go to your dashboard", `${BASE_URL}/vendor/login`)}</div>
    ${para(`No password needed — just enter <strong>${opts.to}</strong> and we'll email you a secure login link each time.`)}
  `;

  await sendEmail({
    to: opts.to,
    subject: "You're live on Pickabuuu 🎉",
    html: layout(body),
    type: "vendor_approved",
  });
}

export async function sendVendorLoginLink(opts: {
  to: string;
  contactName: string;
  businessName: string;
  link: string;
}) {
  const body = `
    ${heading("Vendor Login - Pickabuuu")}
    ${para(`Hi ${opts.contactName.split(" ")[0] || "there"},`)}
    ${para(`Click the button below to open your <strong>${opts.businessName}</strong> dashboard on Pickabuuu. This link expires in 30 minutes.`)}
    <div style="text-align:center; margin-bottom: 30px; margin-top: 20px;">${btn("Open my dashboard", opts.link)}</div>
    ${para(`<span style="font-size:12px;color:#888">If you didn't request this, you can safely ignore this email.</span>`)}
  `;

  await sendEmail({
    to: opts.to,
    subject: "Your Pickabuuu vendor login link",
    html: layout(body),
    type: "vendor_login",
  });
}

export async function sendCohostInviteEmail(opts: {
  to: string;
  wishlistId: string;
  eventName: string;
  inviterName: string;
}) {
  const body = `
    ${heading("You've been invited to co-host a wishlist!")}
    ${para(`Hi there,`)}
    ${para(`<strong>${opts.inviterName}</strong> has invited you to co-host their wishlist for <strong>${opts.eventName}</strong> on Pickabuuu.`)}
    ${para(`As a co-host, you can manage the blocklist, view share tokens, check analytics, and manage pending address requests for this wishlist.`)}
    <div style="text-align:center; margin-bottom: 30px; margin-top: 20px;">${btn("Accept Invite & Go to Dashboard", `${BASE_URL}/dashboard`)}</div>
    ${para(`If you don't have a Pickabuuu account yet, just sign up with this email address (<strong>${opts.to}</strong>) and the wishlist will automatically appear in your dashboard.`)}
  `;

  await sendEmail({
    to: opts.to,
    subject: `${opts.inviterName} invited you to co-host a wishlist on Pickabuuu!`,
    html: layout(body),
    type: "cohost_invite",
  });
}

export async function sendAddressApprovedEmail(opts: {
  to: string;
  guestName: string;
  hostName: string;
  eventName: string;
  wishlistSlug: string;
  shippingAddress: string;
  itemName?: string;
  itemUrl?: string;
}) {
  const itemLine = opts.itemName ? `<p style="margin:8px 0;font-size:14px;color:#5a3030;">For gift: <strong>${opts.itemName}</strong></p>` : "";
  const buyBtn = opts.itemUrl ? `${btn("Order on Retailer Store", opts.itemUrl)}<br>` : "";
  const body = `
    ${heading("Delivery Address Approved ✦")}
    ${para(`Dear ${opts.guestName || "there"},`)}
    ${para(`Great news! <strong>${opts.hostName}</strong> has approved your delivery address request for <em>${opts.eventName}</em>.`)}
    ${itemLine}
    <div style="background-color:#fcfbf8;border:1px solid #ebd9c8;border-radius:12px;padding:16px;margin:20px 0;text-align:left;">
      <p style="margin:0 0 8px;font-size:11px;font-weight:bold;text-transform:uppercase;letter-spacing:0.12em;color:#5c1220;">📍 Host Delivery Address</p>
      <p style="margin:0;font-size:14px;line-height:1.6;color:#2c1810;font-family:monospace;white-space:pre-wrap;background:#fff;padding:12px;border-radius:8px;border:1px solid #f0e6dc;">${opts.shippingAddress}</p>
      <p style="margin:10px 0 0;font-size:11px;color:#8a6a55;">Please use this address as the delivery/shipping address when placing your order online.</p>
    </div>
    ${buyBtn}
    ${gold_rule()}
    ${para("You can also view the delivery address and wishlist anytime directly on Pickabuuu:")}
    ${btn("Open Wishlist Card", `${BASE_URL}/w/${opts.wishlistSlug}?email=${encodeURIComponent(opts.to)}`)}
  `;

  await sendEmail({
    to: opts.to,
    subject: `Delivery Address Approved — ${opts.eventName} ✦`,
    html: layout(body),
    type: "address_approved",
  });
}
