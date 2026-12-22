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

async function run() {
  const browser = await chromium.launch({ channel: "chrome", headless: true });
  const mobileOptions = {
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
    userAgent:
      "Mozilla/5.0 (iPhone; CPU iPhone OS 16_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/16.6 Mobile/15E148 Safari/604.1",
  };

  const context = await browser.newContext(mobileOptions);
  await context.addInitScript((token) => {
    localStorage.setItem("pickabuuu_token", token);
  }, hostToken);

  // 1. Create Wishlist Step 4 Review
  const createPage = await context.newPage();
  await createPage.goto(`${BASE_URL}/create`, { waitUntil: "domcontentloaded" });
  await createPage.waitForTimeout(1000);

  try {
    await createPage.click('text="Birthday"');
    await createPage.waitForTimeout(300);
    await createPage.fill('input#ename', "Jayaraman's 25th Celebration");
    await createPage.click('button:has-text("Continue")');
    await createPage.waitForTimeout(600);

    // Step 2: keep link_only (no modal popups) and continue
    await createPage.click('button:has-text("Continue")');
    await createPage.waitForTimeout(600);

    // Step 3: fill date and submit to step 4
    const futureDate = new Date(Date.now() + 30 * 86400000).toISOString().split("T")[0];
    await createPage.fill('input#edate', futureDate);
    await createPage.fill('textarea#msg', "Looking forward to celebrating with everyone!");
    await createPage.click('button[type="submit"], button:has-text("Continue")');
    await createPage.waitForTimeout(1000);

    await createPage.screenshot({
      path: path.join(OUTPUT_DIR, "05_Wishlist_Creation_And_Host_Flow/07_Create_Wishlist_Step4_Review_And_Confirm.png"),
      fullPage: true,
    });
    console.log("✅ Saved: 05_Wishlist_Creation_And_Host_Flow/07_Create_Wishlist_Step4_Review_And_Confirm.png");
  } catch (e) {
    console.log("⚠️ Step 4 error:", e.message);
  }

  // 2. Planner Setup Steps 3, 4, 5
  const planPage = await context.newPage();
  await planPage.goto(`${BASE_URL}/planner/new`, { waitUntil: "domcontentloaded" });
  await planPage.waitForTimeout(1000);

  try {
    await planPage.click('button:has-text("Birthday")');
    await planPage.waitForTimeout(300);
    await planPage.click('button:has-text("Continue")');
    await planPage.waitForTimeout(600);

    // Step 2
    const futureDate = new Date(Date.now() + 60 * 86400000).toISOString().split("T")[0];
    await planPage.fill('input[type="date"]', futureDate);
    await planPage.fill('input[placeholder*="city" i]', "Chennai");
    await planPage.click('button:has-text("50–100")');
    await planPage.waitForTimeout(400);

    // Submit form / click Continue
    const submitBtn = await planPage.$('button[type="submit"], button:has-text("Continue")');
    if (submitBtn) await submitBtn.click();
    await planPage.waitForTimeout(800);

    // Step 3 Screenshot
    await planPage.screenshot({
      path: path.join(OUTPUT_DIR, "06_Event_Planner_Suite/06_Planner_Setup_Step3_Venue_Selection.png"),
      fullPage: true,
    });
    console.log("✅ Saved: 06_Event_Planner_Suite/06_Planner_Setup_Step3_Venue_Selection.png");

    // Select venue and advance to Step 4
    await planPage.click('button:has-text("Banquet Hall")');
    await planPage.waitForTimeout(300);
    await planPage.click('button:has-text("Continue")');
    await planPage.waitForTimeout(800);

    // Step 4 Screenshot
    await planPage.screenshot({
      path: path.join(OUTPUT_DIR, "06_Event_Planner_Suite/07_Planner_Setup_Step4_Catering_And_Services.png"),
      fullPage: true,
    });
    console.log("✅ Saved: 06_Event_Planner_Suite/07_Planner_Setup_Step4_Catering_And_Services.png");

    // Advance to Step 5
    await planPage.click('button:has-text("Continue")');
    await planPage.waitForTimeout(800);

    // Step 5 Screenshot
    await planPage.screenshot({
      path: path.join(OUTPUT_DIR, "06_Event_Planner_Suite/08_Planner_Setup_Step5_Budget_Estimator.png"),
      fullPage: true,
    });
    console.log("✅ Saved: 06_Event_Planner_Suite/08_Planner_Setup_Step5_Budget_Estimator.png");
  } catch (e) {
    console.log("⚠️ Planner steps error:", e.message);
  }

  // 3. Privacy Panel in Manage Wishlist
  const managePage = await context.newPage();
  await managePage.goto(`${BASE_URL}/dashboard/list/52d8c254-bfc8-4c54-ad55-23b29fff6cea`, { waitUntil: "domcontentloaded" });
  await managePage.waitForTimeout(1500);

  try {
    const privacyPanel = await managePage.$('text="Privacy & access", text="Visibility"');
    if (privacyPanel) {
      await privacyPanel.scrollIntoViewIfNeeded();
      await managePage.waitForTimeout(500);
      await managePage.screenshot({
        path: path.join(OUTPUT_DIR, "09_Host_Logged_In/16_Manage_Wishlist_Privacy_Panel.png"),
        fullPage: false,
      });
      console.log("✅ Saved: 09_Host_Logged_In/16_Manage_Wishlist_Privacy_Panel.png");
    }
  } catch (e) {
    console.log("⚠️ Privacy panel error:", e.message);
  }

  await browser.close();
  console.log("🎉 Complete finish pass done!");
}

run().catch(console.error);
