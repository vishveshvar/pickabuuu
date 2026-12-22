import { chromium } from "playwright";
import fs from "fs";
import path from "path";
import crypto from "crypto";

const BASE_URL = "http://localhost:8080";
const OUTPUT_DIR = path.resolve("..", "app_design_screenshots");
const JWT_SECRET = "your_very_long_random_jwt_secret_here";

function base64Url(obj) {
  return Buffer.from(typeof obj === "string" ? obj : JSON.stringify(obj))
    .toString("base64")
    .replace(/=/g, "")
    .replace(/\+/g, "-")
    .replace(/\//g, "_");
}

function signJwt(payload) {
  const header = { alg: "HS256", typ: "JWT" };
  const exp = Math.floor(Date.now() / 1000) + 7 * 24 * 60 * 60;
  const fullPayload = { ...payload, exp, iat: Math.floor(Date.now() / 1000) };
  const encodedHeader = base64Url(header);
  const encodedPayload = base64Url(fullPayload);
  const signature = crypto
    .createHmac("sha256", JWT_SECRET)
    .update(`${encodedHeader}.${encodedPayload}`)
    .digest("base64")
    .replace(/=/g, "")
    .replace(/\+/g, "-")
    .replace(/\//g, "_");
  return `${encodedHeader}.${encodedPayload}.${signature}`;
}

const hostToken = signJwt({
  user_id: "3fa6c00c-e7de-4d2d-b22b-25cdb43a0b94",
  email: "jayaraman.offx@gmail.com",
  is_admin: false,
  admin_role: null,
});

const plannerToken = signJwt({
  user_id: "8a75ac4c-2892-4fd0-9448-f4cbc2776d73",
  email: "jayaramanj100@gmail.com",
  is_admin: false,
  admin_role: null,
});

const vendorToken = signJwt({
  vendor_id: 6,
  scope: "vendor",
});

const mobileOptions = {
  viewport: { width: 390, height: 844 },
  deviceScaleFactor: 2,
  isMobile: true,
  hasTouch: true,
  userAgent:
    "Mozilla/5.0 (iPhone; CPU iPhone OS 16_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/16.6 Mobile/15E148 Safari/604.1",
};

async function takeSnap(page, relPath, filename, fullPage = true) {
  const savePath = path.join(OUTPUT_DIR, filename);
  console.log(`📸 Capturing: ${filename}...`);
  try {
    if (relPath) {
      await page.goto(`${BASE_URL}${relPath}`, { waitUntil: "networkidle", timeout: 25000 }).catch(async () => {
        await page.goto(`${BASE_URL}${relPath}`, { waitUntil: "domcontentloaded" });
      });
      await page.waitForTimeout(1500);
    }
    await page.screenshot({ path: savePath, fullPage });
    console.log(`   ✅ Saved: ${filename}`);
  } catch (err) {
    console.error(`   ❌ Failed on ${filename}:`, err.message);
  }
}

async function run() {
  console.log("🚀 Starting Targeted Recapture of Audited Screens...");
  const browser = await chromium.launch({
    channel: "chrome",
    headless: true,
    args: ["--no-sandbox", "--disable-setuid-sandbox"],
  });

  // ── 1. Public Pages: Reviews & Amazon Partner Store ──────────────────────
  const publicContext = await browser.newContext(mobileOptions);
  const publicPage = await publicContext.newPage();

  console.log("\n--- 1. Recapturing Public Reviews & Amazon Store ---");
  await takeSnap(publicPage, "/reviews", "01_Public_Marketing_Pages/08_Customer_Reviews_Testimonials_Full.png");
  await takeSnap(publicPage, "/brands/amazon", "01_Public_Marketing_Pages/13_Partner_Store_Amazon_Landing_Full.png");

  // ── 2. Vendor Marketplace Public & Cards ─────────────────────────────────
  console.log("\n--- 2. Recapturing Vendor Marketplace Public Views ---");
  await takeSnap(publicPage, "/vendors", "07_Vendor_Marketplace/01_Vendor_Marketplace_Home_Full.png");
  await takeSnap(publicPage, "/vendors/all", "07_Vendor_Marketplace/02_Vendor_Directory_All_Vendors_Full.png");
  await takeSnap(publicPage, "/vendors/brownie-brown-loog8", "07_Vendor_Marketplace/06_Public_Vendor_Profile_Detail_Full.png");

  // ── 3. Guest Wishlist Cheer Wall with Real Cheers ────────────────────────
  console.log("\n--- 3. Recapturing Wishlist Cheer Wall ---");
  try {
    await publicPage.goto(`${BASE_URL}/w/jaqpw7t7`, { waitUntil: "networkidle" }).catch(async () => {
      await publicPage.goto(`${BASE_URL}/w/jaqpw7t7`, { waitUntil: "domcontentloaded" });
    });
    await publicPage.waitForTimeout(1500);
    const cheerSection = await publicPage.$('section:has-text("cheer"), div:has-text("Leave a cheer"), h2:has-text("Cheer")');
    if (cheerSection) {
      await cheerSection.scrollIntoViewIfNeeded();
      await publicPage.waitForTimeout(800);
      await cheerSection.screenshot({ path: path.join(OUTPUT_DIR, "03_Guest_Wishlist_And_Modals/06_Wishlist_Cheer_Board_Wall.png") });
      console.log("   ✅ Saved: 03_Guest_Wishlist_And_Modals/06_Wishlist_Cheer_Board_Wall.png");
    } else {
      await takeSnap(publicPage, null, "03_Guest_Wishlist_And_Modals/06_Wishlist_Cheer_Board_Wall.png", false);
    }
  } catch (e) {
    console.log("   ⚠️ Cheer wall error:", e.message);
  }
  await publicContext.close();

  // ── 4. Authenticated Host Views (Replacing unauth login duplicates) ───────
  console.log("\n--- 4. Recapturing Authenticated Host Views ---");
  const hostContext = await browser.newContext(mobileOptions);
  await hostContext.addInitScript((token) => {
    localStorage.setItem("pickabuuu_token", token);
  }, hostToken);

  const hostPage = await hostContext.newPage();
  // Clean replacement for 05/03 and 05/04
  await takeSnap(hostPage, "/dashboard", "05_Wishlist_Creation_And_Host_Flow/03_Host_Dashboard_Full.png");
  await takeSnap(hostPage, "/my-lists", "05_Wishlist_Creation_And_Host_Flow/04_My_Saved_Wishlists_Full.png");

  // Host Dashboard Active & Past tabs (rich with 1 past event)
  await takeSnap(hostPage, "/dashboard", "09_Host_Logged_In/01_Host_Dashboard_Active_Lists.png");
  await takeSnap(hostPage, "/dashboard?tab=past", "09_Host_Logged_In/13_Dashboard_Past_Celebrations_Tab.png");
  await hostContext.close();

  // ── 5. Authenticated Event Planner Step 1 ────────────────────────────────
  console.log("\n--- 5. Recapturing Authenticated Planner Setup Step 1 ---");
  const plannerContext = await browser.newContext(mobileOptions);
  await plannerContext.addInitScript((token) => {
    localStorage.setItem("pickabuuu_token", token);
  }, plannerToken);

  const plannerPage = await plannerContext.newPage();
  await takeSnap(plannerPage, "/planner/new", "06_Event_Planner_Suite/02_Event_Planner_Setup_Step_Full.png");
  await plannerContext.close();

  // ── 6. Authenticated Vendor Portal Views ─────────────────────────────────
  console.log("\n--- 6. Recapturing Authenticated Vendor Views ---");
  const vendorContext = await browser.newContext(mobileOptions);
  await vendorContext.addInitScript((token) => {
    localStorage.setItem("pickabuuu_vendor_token", token);
  }, vendorToken);

  const vendorPage = await vendorContext.newPage();
  await takeSnap(vendorPage, "/vendor/dashboard", "07_Vendor_Marketplace/08_Vendor_Portal_Dashboard_Full.png");
  await takeSnap(vendorPage, "/vendor/my-profile", "07_Vendor_Marketplace/10_Vendor_My_Profile_Editor_Full.png");
  await vendorContext.close();

  await browser.close();
  console.log("\n🎉 ALL AUDITED SCREENSHOTS RECAPTURED SUCCESSFULLY!");
}

run().catch((e) => {
  console.error("Fatal run error:", e);
  process.exit(1);
});
