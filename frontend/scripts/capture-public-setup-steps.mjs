import { chromium } from "playwright";
import fs from "fs";
import path from "path";
import crypto from "crypto";

const BASE_URL = "http://localhost:8080";
const OUTPUT_DIR = path.resolve("..", "app_design_screenshots", "05_Wishlist_Creation_And_Host_Flow");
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
  console.log("🚀 Capturing all 4 steps of Public Discovery Setup Modal...");
  
  if (!fs.existsSync(OUTPUT_DIR)) {
    fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  }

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

  const context = await browser.newContext(mobileOptions);
  await context.addInitScript((token) => {
    localStorage.setItem("pickabuuu_token", token);
  }, hostToken);

  const page = await context.newPage();
  await page.goto(`${BASE_URL}/create`, { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(1500);

  // 1. Pick Birthday occasion
  const bdayBtn = await page.$('text="Birthday"');
  if (bdayBtn) await bdayBtn.click();
  await page.waitForTimeout(400);

  // 2. Fill event name
  const nameInput = await page.$('input#ename');
  if (nameInput) await nameInput.fill("Ananya's 25th Birthday Celebration");
  await page.waitForTimeout(400);

  // 3. Continue to Step 2
  const step1Btn = await page.$('button:has-text("Continue")');
  if (step1Btn) await step1Btn.click();
  await page.waitForTimeout(1000);

  // 4. Click Public Discovery to trigger Public Setup Modal
  const publicDisc = await page.$('text="Public Discovery"');
  if (publicDisc) await publicDisc.click();
  await page.waitForTimeout(1000);

  // --- STEP 1: COVER ---
  console.log("📸 Capturing Step 1: Cover...");
  await page.screenshot({
    path: path.join(OUTPUT_DIR, "08_Public_Setup_Modal_POPUP.png"),
    fullPage: false,
  });
  await page.screenshot({
    path: path.join(OUTPUT_DIR, "08a_Public_Setup_Modal_Step1_Cover_POPUP.png"),
    fullPage: false,
  });
  console.log("   ✅ Saved Step 1 (Cover)");

  // --- ADVANCE TO STEP 2: NAME ---
  console.log("📸 Advancing to Step 2: Name...");
  const nextBtn1 = await page.$('div[role="dialog"] button:has-text("Next")');
  if (nextBtn1) await nextBtn1.click();
  await page.waitForTimeout(800);

  // Fill in sample bio that fits cleanly in the mobile textarea
  const bioInput = await page.$('div[role="dialog"] textarea');
  if (bioInput) {
    await bioInput.fill("Celebrating with close friends & family! 🎉");
    await page.waitForTimeout(400);
  }

  await page.screenshot({
    path: path.join(OUTPUT_DIR, "08b_Public_Setup_Modal_Step2_Name_POPUP.png"),
    fullPage: false,
  });
  await page.screenshot({
    path: path.join(OUTPUT_DIR, "09_Public_Setup_Modal_Step2_Name_POPUP.png"),
    fullPage: false,
  });
  console.log("   ✅ Saved Step 2 (Name & Bio)");

  // --- ADVANCE TO STEP 3: CITY ---
  console.log("📸 Advancing to Step 3: City...");
  const nextBtn2 = await page.$('div[role="dialog"] button:has-text("Next")');
  if (nextBtn2) await nextBtn2.click();
  await page.waitForTimeout(800);

  // Select Chennai from the combobox
  const cityCombobox = await page.$('div[role="dialog"] button[role="combobox"]');
  if (cityCombobox) {
    await cityCombobox.click();
    await page.waitForTimeout(500);

    const searchInput = await page.$('div[role="dialog"] input[placeholder*="Search city"]');
    if (searchInput) {
      await searchInput.fill("Chennai");
      await page.waitForTimeout(300);
      await page.keyboard.press("Enter");
      await page.waitForTimeout(600);
    }
  }

  await page.screenshot({
    path: path.join(OUTPUT_DIR, "08c_Public_Setup_Modal_Step3_City_POPUP.png"),
    fullPage: false,
  });
  await page.screenshot({
    path: path.join(OUTPUT_DIR, "10_Public_Setup_Modal_Step3_City_POPUP.png"),
    fullPage: false,
  });
  console.log("   ✅ Saved Step 3 (City)");

  // --- ADVANCE TO STEP 4: CONFIRM ---
  console.log("📸 Advancing to Step 4: Confirm...");
  const nextBtn3 = await page.$('div[role="dialog"] button:has-text("Next")');
  if (nextBtn3) await nextBtn3.click();
  await page.waitForTimeout(800);

  // Check the consent checkbox so "Save & Continue" button is active
  const consentCheckbox = await page.$('div[role="dialog"] button#consent, div[role="dialog"] input#consent, div[role="dialog"] label[for="consent"]');
  if (consentCheckbox) {
    await consentCheckbox.click();
    await page.waitForTimeout(400);
  }

  await page.screenshot({
    path: path.join(OUTPUT_DIR, "08d_Public_Setup_Modal_Step4_Confirm_POPUP.png"),
    fullPage: false,
  });
  await page.screenshot({
    path: path.join(OUTPUT_DIR, "11_Public_Setup_Modal_Step4_Confirm_POPUP.png"),
    fullPage: false,
  });
  console.log("   ✅ Saved Step 4 (Confirm & Consent)");

  await context.close();
  await browser.close();
  console.log("🎉 All 4 steps successfully captured!");
}

run().catch(console.error);
