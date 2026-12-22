import { chromium } from "playwright";
import fs from "fs";
import path from "path";
import crypto from "crypto";

const BASE_URL = "http://localhost:8080";
const OUTPUT_BASE = path.resolve("..", "app_design_screenshots");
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

async function run() {
  console.log("🚀 Starting Robust Missing Screens Capture Suite...");

  const browser = await chromium.launch({
    channel: "chrome",
    headless: true,
  });

  const mobileOptions = {
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
    userAgent:
      "Mozilla/5.0 (iPhone; CPU iPhone OS 16_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/16.6 Mobile/15E148 Safari/604.1",
  };

  const saveSnap = async (page, relPath, fullPage = false) => {
    const dest = path.join(OUTPUT_BASE, relPath);
    const dir = path.dirname(dest);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    await page.screenshot({ path: dest, fullPage });
    console.log(`   ✅ Saved: ${relPath}`);
  };

  // 1. Homepage Mobile Menu Drawer
  try {
    console.log("\n--- [1] Homepage Mobile Navigation Drawer ---");
    const ctx = await browser.newContext(mobileOptions);
    const page = await ctx.newPage();
    await page.goto(`${BASE_URL}/`, { waitUntil: "domcontentloaded" });
    await page.waitForTimeout(1200);

    await page.evaluate(() => {
      const btn = document.querySelector('button[aria-label="Toggle Menu"]');
      if (btn) btn.click();
    });
    await page.waitForTimeout(600);
    await saveSnap(page, "01_Public_Marketing_Pages/01b_Homepage_Mobile_Menu_Drawer_POPUP.png", false);
    await ctx.close();
  } catch (e) { console.error("   ❌ [1] Error:", e.message); }

  // 1b. Discover Filters Panel Scrolled
  try {
    console.log("\n--- [1b] Discover Filters Panel Scrolled ---");
    const ctx = await browser.newContext(mobileOptions);
    const page = await ctx.newPage();
    await page.goto(`${BASE_URL}/discover`, { waitUntil: "domcontentloaded" });
    await page.waitForTimeout(1200);

    const filterBtn = await page.$('button:has-text("Filters")');
    if (filterBtn) {
      await filterBtn.click();
      await page.waitForTimeout(500);

      const minInput = await page.$('input[placeholder="Min"]');
      if (minInput) await minInput.fill("1000");
      const maxInput = await page.$('input[placeholder="Max"]');
      if (maxInput) await maxInput.fill("10000");

      await page.evaluate(() => {
        window.scrollTo({ top: 310, behavior: "instant" });
      });
      await page.waitForTimeout(600);

      await saveSnap(page, "01_Public_Marketing_Pages/02b_Discover_Filters_Drawer_POPUP.png", false);
    }
    await ctx.close();
  } catch (e) { console.error("   ❌ [1b] Error:", e.message); }

  // 2. Password-Protected Wishlist Lock Screen
  try {
    console.log("\n--- [2] Password-Protected Wishlist Lock Screen ---");
    const ctx = await browser.newContext(mobileOptions);
    const page = await ctx.newPage();
    await page.goto(`${BASE_URL}/w/e2n37diy`, { waitUntil: "domcontentloaded" });
    await page.waitForTimeout(1500);
    await saveSnap(page, "03_Guest_Wishlist_And_Modals/08_Password_Protected_Wishlist_Lock_Screen.png", true);
    await ctx.close();
  } catch (e) { console.error("   ❌ [2] Error:", e.message); }

  // 3. Resend Cancel Links Modal
  try {
    console.log("\n--- [3] Resend Cancel Links Modal ---");
    const ctx = await browser.newContext(mobileOptions);
    const page = await ctx.newPage();
    await page.goto(`${BASE_URL}/w/st3xgqid`, { waitUntil: "domcontentloaded" });
    await page.waitForTimeout(1500);

    await page.evaluate(() => {
      const buttons = Array.from(document.querySelectorAll("button"));
      const btn = buttons.find(b => b.textContent.includes("Lost your cancel link?"));
      if (btn) btn.click();
    });
    await page.waitForTimeout(600);

    const emailInput = await page.$('div[role="dialog"] input[type="email"]');
    if (emailInput) {
      await emailInput.fill("karthik.s@example.com");
      await page.waitForTimeout(300);
    }
    await saveSnap(page, "03_Guest_Wishlist_And_Modals/09_Resend_Cancel_Links_MODAL_POPUP.png", false);
    await ctx.close();
  } catch (e) { console.error("   ❌ [3] Error:", e.message); }

  // 4. Wishlist Removed Screen
  try {
    console.log("\n--- [4] Wishlist Removed Screen ---");
    const ctx = await browser.newContext(mobileOptions);
    const page = await ctx.newPage();
    await page.route("**/api/wishlists/slug/removed-wishlist-demo", route => {
      route.fulfill({
        status: 410,
        contentType: "application/json",
        body: JSON.stringify({ error: "This wishlist has been permanently removed" })
      });
    });
    await page.goto(`${BASE_URL}/w/removed-wishlist-demo`, { waitUntil: "domcontentloaded" });
    await page.waitForTimeout(1200);
    await saveSnap(page, "03_Guest_Wishlist_And_Modals/10_Wishlist_Removed_Screen_Full.png", true);
    await ctx.close();
  } catch (e) { console.error("   ❌ [4] Error:", e.message); }

  // 5. Event Planner Detail Tabs
  try {
    console.log("\n--- [5] Event Planner Detail Sub-Tabs ---");
    const ctx = await browser.newContext(mobileOptions);
    await ctx.addInitScript((token) => {
      localStorage.setItem("pickabuuu_token", token);
    }, hostToken);

    const page = await ctx.newPage();
    await page.goto(`${BASE_URL}/planner/birthday-r-bday-48c3k0`, { waitUntil: "domcontentloaded" });
    await page.waitForTimeout(1500);

    // 5a. My Tasks (Checklist)
    await page.goto(`${BASE_URL}/planner/birthday-r-bday-48c3k0?tab=checklist`, { waitUntil: "domcontentloaded" });
    await page.waitForTimeout(1200);
    await saveSnap(page, "06_Event_Planner_Suite/09_Planner_Detail_Tab_Tasks_Checklist.png", true);

    // 5b. Vendors
    await page.goto(`${BASE_URL}/planner/birthday-r-bday-48c3k0?tab=vendors`, { waitUntil: "domcontentloaded" });
    await page.waitForTimeout(1200);
    await saveSnap(page, "06_Event_Planner_Suite/10_Planner_Detail_Tab_Vendors_Shortlist.png", true);

    // 5c. Guests
    await page.goto(`${BASE_URL}/planner/birthday-r-bday-48c3k0?tab=guests`, { waitUntil: "domcontentloaded" });
    await page.waitForTimeout(1200);
    await saveSnap(page, "06_Event_Planner_Suite/11_Planner_Detail_Tab_Guests_And_RSVP.png", true);

    // 5d. Inspiration
    await page.goto(`${BASE_URL}/planner/birthday-r-bday-48c3k0?tab=inspiration`, { waitUntil: "domcontentloaded" });
    await page.waitForTimeout(1200);
    await saveSnap(page, "06_Event_Planner_Suite/12_Planner_Detail_Tab_Inspiration_Moodboard.png", true);

    await ctx.close();
  } catch (e) { console.error("   ❌ [5] Error:", e.message); }

  // 6. Vendor Registration Submitted Success Screen
  try {
    console.log("\n--- [6] Vendor Registration Submitted Success Screen ---");
    const ctx = await browser.newContext(mobileOptions);
    const page = await ctx.newPage();
    await page.goto(`${BASE_URL}/vendors/register?step=success&name=Royal+Bliss+Events+%26+Decor&email=royalbliss%40example.com`, { waitUntil: "domcontentloaded" });
    await page.waitForTimeout(1000);
    await saveSnap(page, "07_Vendor_Marketplace/03b_Vendor_Registration_Success_Screen.png", true);
    await ctx.close();
  } catch (e) { console.error("   ❌ [6] Error:", e.message); }

  // 7. 500 Server Error Boundary Screen
  try {
    console.log("\n--- [7] 500 Server Error Boundary Recovery Screen ---");
    const ctx = await browser.newContext(mobileOptions);
    const page = await ctx.newPage();
    await page.goto(`${BASE_URL}/error-test`, { waitUntil: "domcontentloaded" });
    await page.waitForTimeout(600);
    await page.click('button:has-text("Trigger Test Crash")');
    await page.waitForTimeout(800);
    await saveSnap(page, "08_Legal_And_Support/05_500_Server_Error_Boundary_Full.png", true);
    await ctx.close();
  } catch (e) { console.error("   ❌ [7] Error:", e.message); }

  // 8. Delivery Address Requests Review Modal
  try {
    console.log("\n--- [8] Delivery Address Requests Review Modal ---");
    const ctx = await browser.newContext(mobileOptions);
    await ctx.addInitScript((token) => {
      localStorage.setItem("pickabuuu_token", token);
    }, hostToken);

    const page = await ctx.newPage();
    await page.goto(`${BASE_URL}/dashboard/list/52d8c254-bfc8-4c54-ad55-23b29fff6cea?action=view_address_requests`, {
      waitUntil: "domcontentloaded"
    });
    await page.waitForTimeout(1500);
    await saveSnap(page, "09_Host_Logged_In/11_Manage_Wishlist_Address_Requests_Review_MODAL_POPUP.png", false);
    await ctx.close();
  } catch (e) { console.error("   ❌ [8] Error:", e.message); }

  // 9. Manage Wishlist AI Gift Assistant Panel
  try {
    console.log("\n--- [9] Manage Wishlist AI Gift Assistant Panel ---");
    const ctx = await browser.newContext(mobileOptions);
    await ctx.addInitScript((token) => {
      localStorage.setItem("pickabuuu_token", token);
    }, hostToken);

    const page = await ctx.newPage();
    await page.goto(`${BASE_URL}/dashboard/list/52d8c254-bfc8-4c54-ad55-23b29fff6cea`, {
      waitUntil: "domcontentloaded"
    });
    await page.waitForTimeout(1500);

    const aiHeader = await page.$('h3:has-text("AI gift assistant")');
    if (aiHeader) {
      await aiHeader.scrollIntoViewIfNeeded();
      await page.waitForTimeout(400);

      const hintInput = await page.$('input#hint');
      if (hintInput) await hintInput.fill("loves baking, cozy home aesthetics");
      const budgetInput = await page.$('input#budget');
      if (budgetInput) await budgetInput.fill("2500");

      await saveSnap(page, "09_Host_Logged_In/16_Manage_Wishlist_AI_Gift_Assistant_Panel.png", false);
    }
    await ctx.close();
  } catch (e) { console.error("   ❌ [9] Error:", e.message); }

  // 10. Manage Wishlist Analytics Traffic Chapter
  try {
    console.log("\n--- [10] Manage Wishlist Analytics Traffic Chapter ---");
    const ctx = await browser.newContext(mobileOptions);
    await ctx.addInitScript((token) => {
      localStorage.setItem("pickabuuu_token", token);
    }, hostToken);

    const page = await ctx.newPage();
    await page.goto(`${BASE_URL}/dashboard/list/52d8c254-bfc8-4c54-ad55-23b29fff6cea`, {
      waitUntil: "domcontentloaded"
    });
    await page.waitForTimeout(1500);

    const analyticsHeader = await page.$('h2:has-text("How your wishlist is performing")');
    if (analyticsHeader) {
      await page.evaluate(() => {
        const h = Array.from(document.querySelectorAll("h2")).find(el => el.textContent.includes("How your wishlist is performing"));
        if (h) {
          const rect = h.getBoundingClientRect();
          window.scrollBy(0, rect.top - 70);
        }
      });
      await page.waitForTimeout(600);
      await saveSnap(page, "09_Host_Logged_In/18_Manage_Wishlist_Analytics_Traffic_Chapter.png", false);
    }
    await ctx.close();
  } catch (e) { console.error("   ❌ [10] Error:", e.message); }

  // 11. Confirm Gifts Received Modal
  try {
    console.log("\n--- [11] Confirm Gifts Received Modal ---");
    const ctx = await browser.newContext(mobileOptions);
    await ctx.addInitScript((token) => {
      localStorage.setItem("pickabuuu_token", token);
    }, hostToken);

    const page = await ctx.newPage();
    await page.goto(`${BASE_URL}/dashboard/list/5acadc56-aafb-44bc-a850-21caab75e5fe?action=confirm_gifts`, {
      waitUntil: "domcontentloaded"
    });
    await page.waitForTimeout(1500);
    await saveSnap(page, "09_Host_Logged_In/19_Manage_Wishlist_Confirm_Gifts_Received_MODAL_POPUP.png", false);
    await ctx.close();
  } catch (e) { console.error("   ❌ [11] Error:", e.message); }

  // 12. User Account Avatar Menu Dropdown
  try {
    console.log("\n--- [12] User Account Avatar Menu Dropdown ---");
    const ctx = await browser.newContext(mobileOptions);
    await ctx.addInitScript((token) => {
      localStorage.setItem("pickabuuu_token", token);
    }, hostToken);

    const page = await ctx.newPage();
    await page.goto(`${BASE_URL}/dashboard`, { waitUntil: "domcontentloaded" });
    await page.waitForTimeout(1500);

    await page.click('button[aria-label="Account menu"]');
    await page.waitForSelector('[role="menu"]', { timeout: 4000 }).catch(() => {});
    await page.waitForTimeout(500);
    await saveSnap(page, "09_Host_Logged_In/20_User_Account_Menu_Dropdown_POPUP.png", false);
    await ctx.close();
  } catch (e) { console.error("   ❌ [12] Error:", e.message); }

  // 13. Action Required Payment Details Prompt Modal
  try {
    console.log("\n--- [13] Action Required Payment Details Prompt Modal ---");
    const ctx = await browser.newContext(mobileOptions);
    await ctx.addInitScript((token) => {
      localStorage.setItem("pickabuuu_token", token);
    }, hostToken);

    const page = await ctx.newPage();
    await page.goto(`${BASE_URL}/dashboard/list/52d8c254-bfc8-4c54-ad55-23b29fff6cea?action=add_payment`, {
      waitUntil: "domcontentloaded"
    });
    await page.waitForTimeout(1500);
    await saveSnap(page, "09_Host_Logged_In/21_Action_Required_Payment_Prompt_POPUP.png", false);
    await ctx.close();
  } catch (e) { console.error("   ❌ [13] Error:", e.message); }

  await browser.close();
  console.log("\n🎉 All missing screens pass complete!");
}

run().catch(console.error);
