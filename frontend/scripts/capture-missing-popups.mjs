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
  console.log("🚀 Capturing precise remaining popups...");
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

  // 1. Add a wish modal popup on Manage Wishlist
  const hostContext = await browser.newContext(mobileOptions);
  await hostContext.addInitScript((token) => {
    localStorage.setItem("pickabuuu_token", token);
  }, hostToken);

  const hostPage = await hostContext.newPage();
  await hostPage.goto(`${BASE_URL}/dashboard/list/52d8c254-bfc8-4c54-ad55-23b29fff6cea`, {
    waitUntil: "networkidle",
    timeout: 25000,
  }).catch(async () => {
    await hostPage.goto(`${BASE_URL}/dashboard/list/52d8c254-bfc8-4c54-ad55-23b29fff6cea`, { waitUntil: "domcontentloaded" });
  });
  await hostPage.waitForTimeout(1500);

  const addWishBtn = await hostPage.$('button:has-text("Add a wish")');
  if (addWishBtn) {
    await addWishBtn.click();
    await hostPage.waitForTimeout(1000);
    await hostPage.screenshot({
      path: path.join(OUTPUT_DIR, "09_Host_Logged_In/05_Add_Item_Modal_POPUP.png"),
      fullPage: false,
    });
    console.log("   ✅ Saved: 09_Host_Logged_In/05_Add_Item_Modal_POPUP.png");
  } else {
    console.log("   ⚠️ Could not find 'Add a wish' button");
  }
  await hostContext.close();

  // 2. Delivery address popup on public wishlist for gifter
  const guestContext = await browser.newContext(mobileOptions);
  await guestContext.addInitScript(() => {
    localStorage.setItem(
      "pickabuuu_local_commits",
      JSON.stringify([{ itemId: "04ae06b5-a95a-41c6-9cec-da8f03fe572c", cancelToken: "test", status: "completed" }])
    );
  });

  const guestPage = await guestContext.newPage();
  await guestPage.goto(`${BASE_URL}/w/st3xgqid`, {
    waitUntil: "networkidle",
    timeout: 25000,
  }).catch(async () => {
    await guestPage.goto(`${BASE_URL}/w/st3xgqid`, { waitUntil: "domcontentloaded" });
  });
  await guestPage.waitForTimeout(1500);

  const addressBtn = await guestPage.$('button:has-text("Address")');
  if (addressBtn) {
    await addressBtn.click();
    await guestPage.waitForTimeout(1000);
    await guestPage.screenshot({
      path: path.join(OUTPUT_DIR, "03_Guest_Wishlist_And_Modals/05_Delivery_Address_Request_MODAL_POPUP.png"),
      fullPage: false,
    });
    console.log("   ✅ Saved: 03_Guest_Wishlist_And_Modals/05_Delivery_Address_Request_MODAL_POPUP.png");
  } else {
    console.log("   ⚠️ Could not find 'Address' button");
  }

  await guestContext.close();
  await browser.close();
  console.log("🎉 Popups captured!");
}

run().catch(console.error);
