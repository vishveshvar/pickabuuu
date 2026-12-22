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
  console.log("🚀 Running Final Comprehensive Pass for Any Missing Mobile Screens...");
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

  // =========================================================================
  // 1. CREATE WISHLIST STEP 4 & PUBLIC SETUP MODAL
  // =========================================================================
  console.log("\n--- [Flow 1] Create Wishlist Step 4 & Public Setup Modal ---");
  const hostContext = await browser.newContext(mobileOptions);
  await hostContext.addInitScript((token) => {
    localStorage.setItem("pickabuuu_token", token);
  }, hostToken);

  const createPage = await hostContext.newPage();
  await createPage.goto(`${BASE_URL}/create`, { waitUntil: "domcontentloaded" });
  await createPage.waitForTimeout(1200);

  try {
    const bdayBtn = await createPage.$('text="Birthday"');
    if (bdayBtn) await bdayBtn.click();
    await createPage.waitForTimeout(400);

    const nameInput = await createPage.$('input#ename');
    if (nameInput) await nameInput.fill("Ananya's 25th Birthday Celebration");
    await createPage.waitForTimeout(400);

    const step1Btn = await createPage.$('button:has-text("Continue")');
    if (step1Btn) await step1Btn.click();
    await createPage.waitForTimeout(800);

    // Click Public Discovery to trigger Public Setup Modal POPUP
    const publicDisc = await createPage.$('text="Public Discovery"');
    if (publicDisc) {
      await publicDisc.click();
      await createPage.waitForTimeout(800);
      await createPage.screenshot({
        path: path.join(OUTPUT_DIR, "05_Wishlist_Creation_And_Host_Flow/08_Public_Setup_Modal_POPUP.png"),
        fullPage: false,
      });
      console.log("   ✅ Saved: 05_Wishlist_Creation_And_Host_Flow/08_Public_Setup_Modal_POPUP.png");

      // Close modal by clicking cancel or escape
      const cancelBtn = await createPage.$('button:has-text("Cancel"), button:has-text("Close")');
      if (cancelBtn) await cancelBtn.click();
      else await createPage.keyboard.press("Escape");
      await createPage.waitForTimeout(500);
    }

    // Select link_only so we can proceed cleanly without open dialogs
    const linkOnly = await createPage.$('input#privacy-link, label:has-text("Anyone with the link")');
    if (linkOnly) await linkOnly.click();
    await createPage.waitForTimeout(400);

    const step2Btn = await createPage.$('button:has-text("Continue")');
    if (step2Btn) await step2Btn.click();
    await createPage.waitForTimeout(800);

    // Step 3
    const dateInput = await createPage.$('input#edate');
    if (dateInput) {
      const futureDate = new Date(Date.now() + 30 * 86400000).toISOString().split("T")[0];
      await dateInput.fill(futureDate);
    }
    const noteInput = await createPage.$('textarea#msg');
    if (noteInput) await noteInput.fill("Can't wait to celebrate together! Your presence is the greatest gift.");

    const step3Form = await createPage.$('form');
    if (step3Form) {
      await step3Form.evaluate((f) => f.requestSubmit ? f.requestSubmit() : f.dispatchEvent(new Event('submit', { cancelable: true })));
    } else {
      const step3Btn = await createPage.$('button:has-text("Continue")');
      if (step3Btn) await step3Btn.click();
    }
    await createPage.waitForTimeout(1000);

    await createPage.screenshot({
      path: path.join(OUTPUT_DIR, "05_Wishlist_Creation_And_Host_Flow/07_Create_Wishlist_Step4_Review_And_Confirm.png"),
      fullPage: true,
    });
    console.log("   ✅ Saved: 05_Wishlist_Creation_And_Host_Flow/07_Create_Wishlist_Step4_Review_And_Confirm.png");
  } catch (e) {
    console.log("   ⚠️ Step 4 error:", e.message);
  }

  // =========================================================================
  // 2. EVENT PLANNER SETUP WIZARD (Authenticated) STEPS 2, 3, 4, 5
  // =========================================================================
  console.log("\n--- [Flow 2] Event Planner Setup Wizard Steps 2 to 5 (Authenticated) ---");
  const planPage = await hostContext.newPage();
  await planPage.goto(`${BASE_URL}/planner/new`, { waitUntil: "domcontentloaded" });
  await planPage.waitForTimeout(1200);

  try {
    // Step 1: Select Birthday
    const bdayOption = await planPage.$('button:has-text("Birthday")');
    if (bdayOption) await bdayOption.click();
    await planPage.waitForTimeout(400);

    const step1Next = await planPage.$('button:has-text("Continue")');
    if (step1Next) await step1Next.click();
    await planPage.waitForTimeout(800);

    // Step 2: Date, City, Guest count
    const dateInput = await planPage.$('input[type="date"]');
    if (dateInput) {
      const futureDate = new Date(Date.now() + 60 * 86400000).toISOString().split("T")[0];
      await dateInput.fill(futureDate);
    }
    const cityInput = await planPage.$('input[placeholder*="city" i], input[placeholder*="Chennai" i]');
    if (cityInput) await cityInput.fill("Chennai");

    const guestBtn = await planPage.$('button:has-text("50–100"), button:has-text("25–50")');
    if (guestBtn) await guestBtn.click();
    await planPage.waitForTimeout(500);

    await planPage.screenshot({
      path: path.join(OUTPUT_DIR, "06_Event_Planner_Suite/05_Planner_Setup_Step2_Date_City_Guests.png"),
      fullPage: true,
    });
    console.log("   ✅ Saved: 06_Event_Planner_Suite/05_Planner_Setup_Step2_Date_City_Guests.png");

    // Advance to Step 3
    const step2Next = await planPage.$('button:has-text("Continue")');
    if (step2Next) await step2Next.click();
    await planPage.waitForTimeout(800);

    const venueOpt = await planPage.$('button:has-text("Banquet Hall"), button:has-text("Hotel")');
    if (venueOpt) await venueOpt.click();
    await planPage.waitForTimeout(500);

    await planPage.screenshot({
      path: path.join(OUTPUT_DIR, "06_Event_Planner_Suite/06_Planner_Setup_Step3_Venue_Selection.png"),
      fullPage: true,
    });
    console.log("   ✅ Saved: 06_Event_Planner_Suite/06_Planner_Setup_Step3_Venue_Selection.png");

    // Advance to Step 4
    const step3Next = await planPage.$('button:has-text("Continue")');
    if (step3Next) await step3Next.click();
    await planPage.waitForTimeout(800);

    await planPage.screenshot({
      path: path.join(OUTPUT_DIR, "06_Event_Planner_Suite/07_Planner_Setup_Step4_Catering_And_Services.png"),
      fullPage: true,
    });
    console.log("   ✅ Saved: 06_Event_Planner_Suite/07_Planner_Setup_Step4_Catering_And_Services.png");

    // Advance to Step 5
    const step4Next = await planPage.$('button:has-text("Continue")');
    if (step4Next) await step4Next.click();
    await planPage.waitForTimeout(800);

    await planPage.screenshot({
      path: path.join(OUTPUT_DIR, "06_Event_Planner_Suite/08_Planner_Setup_Step5_Budget_Estimator.png"),
      fullPage: true,
    });
    console.log("   ✅ Saved: 06_Event_Planner_Suite/08_Planner_Setup_Step5_Budget_Estimator.png");
  } catch (e) {
    console.log("   ⚠️ Planner wizard error:", e.message);
  }

  // =========================================================================
  // 3. MANAGE WISHLIST PRIVACY & ACCESS PANEL
  // =========================================================================
  console.log("\n--- [Flow 3] Manage Wishlist Privacy Panel ---");
  const managePage = await hostContext.newPage();
  await managePage.goto(`${BASE_URL}/dashboard/list/52d8c254-bfc8-4c54-ad55-23b29fff6cea`, {
    waitUntil: "domcontentloaded",
  });
  await managePage.waitForTimeout(1500);

  try {
    const privacyEl = await managePage.$('text="Privacy & access", text="Visibility"');
    if (privacyEl) {
      await privacyEl.scrollIntoViewIfNeeded();
      await managePage.waitForTimeout(600);
      await managePage.screenshot({
        path: path.join(OUTPUT_DIR, "09_Host_Logged_In/16_Manage_Wishlist_Privacy_Panel.png"),
        fullPage: false,
      });
      console.log("   ✅ Saved: 09_Host_Logged_In/16_Manage_Wishlist_Privacy_Panel.png");
    }
  } catch (e) {
    console.log("   ⚠️ Privacy panel error:", e.message);
  }

  await hostContext.close();

  // =========================================================================
  // 4. GUEST PUBLIC WISHLIST: CHEER BOARD & CANCEL GIFT MODAL
  // =========================================================================
  console.log("\n--- [Flow 4] Cheer Board & Cancel Gift Confirmation Modal ---");
  const guestContext = await browser.newContext(mobileOptions);
  await guestContext.addInitScript(() => {
    localStorage.setItem(
      "pickabuuu_local_commits",
      JSON.stringify([{ itemId: "04ae06b5-a95a-41c6-9cec-da8f03fe572c", cancelToken: "test_token", status: "completed" }])
    );
  });

  const guestPage = await guestContext.newPage();
  await guestPage.goto(`${BASE_URL}/w/st3xgqid`, { waitUntil: "domcontentloaded" });
  await guestPage.waitForTimeout(1500);

  // Cheer board
  try {
    const cheerHeading = await guestPage.$('text="Leave a cheer"');
    if (cheerHeading) {
      await cheerHeading.scrollIntoViewIfNeeded();
      await guestPage.waitForTimeout(600);
      await guestPage.screenshot({
        path: path.join(OUTPUT_DIR, "03_Guest_Wishlist_And_Modals/06_Wishlist_Cheer_Board_Wall.png"),
        fullPage: false,
      });
      console.log("   ✅ Saved: 03_Guest_Wishlist_And_Modals/06_Wishlist_Cheer_Board_Wall.png");
    }
  } catch (e) {
    console.log("   ⚠️ Cheer board error:", e.message);
  }

  // Cancel Gift Confirmation Modal
  try {
    const cancelGiftBtn = await guestPage.$('button:has-text("Cancel my gift")');
    if (cancelGiftBtn) {
      await cancelGiftBtn.scrollIntoViewIfNeeded();
      await cancelGiftBtn.click();
      await guestPage.waitForTimeout(800);
      await guestPage.screenshot({
        path: path.join(OUTPUT_DIR, "03_Guest_Wishlist_And_Modals/07_Cancel_Gift_Confirmation_MODAL_POPUP.png"),
        fullPage: false,
      });
      console.log("   ✅ Saved: 03_Guest_Wishlist_And_Modals/07_Cancel_Gift_Confirmation_MODAL_POPUP.png");
    }
  } catch (e) {
    console.log("   ⚠️ Cancel gift modal error:", e.message);
  }

  await guestContext.close();
  await browser.close();
  console.log("\n🎉 ALL FINAL PASS SCREENSHOTS CAPTURED!");
}

run().catch(console.error);
