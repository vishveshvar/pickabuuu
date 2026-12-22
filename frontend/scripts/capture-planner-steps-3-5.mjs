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
  console.log("🚀 Capturing Planner Steps 3, 4, 5...");
  const browser = await chromium.launch({ channel: "chrome", headless: true });
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
  });
  await context.addInitScript((token) => {
    localStorage.setItem("pickabuuu_token", token);
  }, hostToken);

  const page = await context.newPage();
  await page.goto(`${BASE_URL}/planner/new`, { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(1200);

  // Step 1
  await page.click('button:has-text("Birthday")');
  await page.waitForTimeout(300);
  await page.click('button:has-text("Continue")');
  await page.waitForTimeout(800);

  // Step 2
  const futureDate = new Date(Date.now() + 60 * 86400000).toISOString().split("T")[0];
  await page.fill('input[type="date"]', futureDate);
  await page.fill('input[placeholder*="Type your city"]', "Chennai");
  await page.waitForTimeout(300);

  // Click guest count which submits Step 2 form -> transitions to Step 3
  await page.click('button:has-text("50–100")');
  await page.waitForTimeout(1200);

  // Step 3
  await page.screenshot({
    path: path.join(OUTPUT_DIR, "06_Event_Planner_Suite/06_Planner_Setup_Step3_Venue_Selection.png"),
    fullPage: true,
  });
  console.log("✅ Saved: 06_Event_Planner_Suite/06_Planner_Setup_Step3_Venue_Selection.png");

  // Select venue on Step 3
  await page.click('button:has-text("Banquet Hall")');
  await page.waitForTimeout(400);

  // Click Continue to advance to Step 4
  await page.click('button:has-text("Continue")');
  await page.waitForTimeout(1200);

  // Step 4
  await page.screenshot({
    path: path.join(OUTPUT_DIR, "06_Event_Planner_Suite/07_Planner_Setup_Step4_Catering_And_Services.png"),
    fullPage: true,
  });
  console.log("✅ Saved: 06_Event_Planner_Suite/07_Planner_Setup_Step4_Catering_And_Services.png");

  // Click Continue to advance to Step 5
  await page.click('button:has-text("Continue")');
  await page.waitForTimeout(1200);

  // Step 5
  await page.screenshot({
    path: path.join(OUTPUT_DIR, "06_Event_Planner_Suite/08_Planner_Setup_Step5_Budget_Estimator.png"),
    fullPage: true,
  });
  console.log("✅ Saved: 06_Event_Planner_Suite/08_Planner_Setup_Step5_Budget_Estimator.png");

  await browser.close();
  console.log("🎉 Done!");
}

run().catch(console.error);
