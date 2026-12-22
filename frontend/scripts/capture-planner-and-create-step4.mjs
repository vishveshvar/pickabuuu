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

  // 1. Planner Setup Steps 3, 4, 5
  console.log("--- Planner Setup Wizard ---");
  const planPage = await context.newPage();
  await planPage.goto(`${BASE_URL}/planner/new`, { waitUntil: "domcontentloaded" });
  await planPage.waitForTimeout(1200);

  try {
    await planPage.click('button:has-text("Birthday")');
    await planPage.waitForTimeout(400);
    await planPage.click('button:has-text("Continue")');
    await planPage.waitForTimeout(800);

    // Step 2: Date, City, Guest count
    const futureDate = new Date(Date.now() + 60 * 86400000).toISOString().split("T")[0];
    await planPage.fill('input[type="date"]', futureDate);
    await planPage.fill('input[placeholder*="city" i]', "Chennai");
    await planPage.waitForTimeout(300);

    // Click city suggestion if open or blur
    const cityItem = await planPage.$('button:has-text("Chennai")');
    if (cityItem) await cityItem.click();
    else await planPage.keyboard.press("Tab");

    // Click guest count
    await planPage.click('button:has-text("50–100")');
    await planPage.waitForTimeout(600);

    // Click Continue to Step 3
    await planPage.click('button:has-text("Continue")');
    await planPage.waitForTimeout(1000);

    // Step 3
    await planPage.screenshot({
      path: path.join(OUTPUT_DIR, "06_Event_Planner_Suite/06_Planner_Setup_Step3_Venue_Selection.png"),
      fullPage: true,
    });
    console.log("   ✅ Saved: 06_Event_Planner_Suite/06_Planner_Setup_Step3_Venue_Selection.png");

    // Select venue
    await planPage.click('button:has-text("Banquet Hall")');
    await planPage.waitForTimeout(400);
    await planPage.click('button:has-text("Continue")');
    await planPage.waitForTimeout(1000);

    // Step 4
    await planPage.screenshot({
      path: path.join(OUTPUT_DIR, "06_Event_Planner_Suite/07_Planner_Setup_Step4_Catering_And_Services.png"),
      fullPage: true,
    });
    console.log("   ✅ Saved: 06_Event_Planner_Suite/07_Planner_Setup_Step4_Catering_And_Services.png");

    // Advance to Step 5
    await planPage.click('button:has-text("Continue")');
    await planPage.waitForTimeout(1000);

    // Step 5
    await planPage.screenshot({
      path: path.join(OUTPUT_DIR, "06_Event_Planner_Suite/08_Planner_Setup_Step5_Budget_Estimator.png"),
      fullPage: true,
    });
    console.log("   ✅ Saved: 06_Event_Planner_Suite/08_Planner_Setup_Step5_Budget_Estimator.png");
  } catch (e) {
    console.log("   ⚠️ Planner wizard error:", e.message);
  }

  // 2. Create Wishlist Step 4
  console.log("--- Create Wishlist Step 4 Review ---");
  const createPage = await context.newPage();
  await createPage.goto(`${BASE_URL}/create`, { waitUntil: "domcontentloaded" });
  await createPage.waitForTimeout(1200);

  try {
    await createPage.click('text="Birthday"');
    await createPage.waitForTimeout(300);
    await createPage.fill('input#ename', "Jayaraman's 25th Celebration");
    await createPage.click('button:has-text("Continue")');
    await createPage.waitForTimeout(800);

    // Step 2: click Continue -> opens public setup modal
    await createPage.click('button:has-text("Continue")');
    await createPage.waitForTimeout(800);

    // In modal, click "Save & Continue" or Next through 4 steps of PublicSetupModal
    for (let i = 0; i < 4; i++) {
      const modalNext = await createPage.$('div[role="dialog"] button:has-text("Next"), div[role="dialog"] button:has-text("Save & Continue"), div[role="dialog"] button:has-text("Confirm"), div[role="dialog"] button:has-text("Save")');
      if (modalNext) {
        await modalNext.click();
        await createPage.waitForTimeout(500);
      }
    }

    // Now on Step 3
    const futureDate = new Date(Date.now() + 30 * 86400000).toISOString().split("T")[0];
    const edateInput = await createPage.$('input#edate');
    if (edateInput) {
      await edateInput.fill(futureDate);
      await createPage.waitForTimeout(300);
      await createPage.click('button:has-text("Continue"), button[type="submit"]');
      await createPage.waitForTimeout(1000);

      await createPage.screenshot({
        path: path.join(OUTPUT_DIR, "05_Wishlist_Creation_And_Host_Flow/07_Create_Wishlist_Step4_Review_And_Confirm.png"),
        fullPage: true,
      });
      console.log("   ✅ Saved: 05_Wishlist_Creation_And_Host_Flow/07_Create_Wishlist_Step4_Review_And_Confirm.png");
    }
  } catch (e) {
    console.log("   ⚠️ Create wishlist Step 4 error:", e.message);
  }

  await browser.close();
  console.log("🎉 Pass complete!");
}

run().catch(console.error);
