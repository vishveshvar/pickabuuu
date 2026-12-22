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
  console.log("🚀 Starting Final Check: Capturing All Missing Deep Flows & Popups...");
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
  // 1. CREATE WISHLIST WIZARD STEPS 2, 3, 4
  // =========================================================================
  console.log("\n--- [Flow 1] Create Wishlist 4-Step Wizard ---");
  const hostContext = await browser.newContext(mobileOptions);
  await hostContext.addInitScript((token) => {
    localStorage.setItem("pickabuuu_token", token);
  }, hostToken);

  const createPage = await hostContext.newPage();
  await createPage.goto(`${BASE_URL}/create`, { waitUntil: "networkidle", timeout: 25000 }).catch(async () => {
    await createPage.goto(`${BASE_URL}/create`, { waitUntil: "domcontentloaded" });
  });
  await createPage.waitForTimeout(1000);

  // Pick birthday and type name
  try {
    const bdayBtn = await createPage.$('text="Birthday"');
    if (bdayBtn) await bdayBtn.click();
    await createPage.waitForTimeout(400);

    const nameInput = await createPage.$('input#ename');
    if (nameInput) {
      await nameInput.fill("Ananya's 25th Birthday Celebration");
      await createPage.waitForTimeout(400);
    }

    // Advance to Step 2
    const step1Continue = await createPage.$('button:has-text("Continue")');
    if (step1Continue) {
      await step1Continue.click();
      await createPage.waitForTimeout(1000);
      await createPage.screenshot({
        path: path.join(OUTPUT_DIR, "05_Wishlist_Creation_And_Host_Flow/05_Create_Wishlist_Step2_Privacy_Selection.png"),
        fullPage: true,
      });
      console.log("   ✅ Saved: 05_Wishlist_Creation_And_Host_Flow/05_Create_Wishlist_Step2_Privacy_Selection.png");

      // Advance to Step 3
      const step2Continue = await createPage.$('button:has-text("Continue")');
      if (step2Continue) {
        await step2Continue.click();
        await createPage.waitForTimeout(1000);

        // Fill date & shipping address for rich Step 3 view
        const dateInput = await createPage.$('input#edate');
        if (dateInput) {
          const futureDate = new Date(Date.now() + 30 * 86400000).toISOString().split("T")[0];
          await dateInput.fill(futureDate);
        }
        const noteInput = await createPage.$('textarea#msg');
        if (noteInput) await noteInput.fill("Can't wait to celebrate together! Your presence is the greatest gift.");

        const addrInput = await createPage.$('textarea#saddr');
        if (addrInput) await addrInput.fill("Flat 4B, Emerald Heights, Anna Nagar West, Chennai - 600040");

        await createPage.waitForTimeout(600);
        await createPage.screenshot({
          path: path.join(OUTPUT_DIR, "05_Wishlist_Creation_And_Host_Flow/06_Create_Wishlist_Step3_Details_And_Address.png"),
          fullPage: true,
        });
        console.log("   ✅ Saved: 05_Wishlist_Creation_And_Host_Flow/06_Create_Wishlist_Step3_Details_And_Address.png");

        // Advance to Step 4 (Review)
        const step3Continue = await createPage.$('button:has-text("Continue")');
        if (step3Continue) {
          await step3Continue.click();
          await createPage.waitForTimeout(1000);
          await createPage.screenshot({
            path: path.join(OUTPUT_DIR, "05_Wishlist_Creation_And_Host_Flow/07_Create_Wishlist_Step4_Review_And_Confirm.png"),
            fullPage: true,
          });
          console.log("   ✅ Saved: 05_Wishlist_Creation_And_Host_Flow/07_Create_Wishlist_Step4_Review_And_Confirm.png");
        }
      }
    }
  } catch (e) {
    console.log("   ⚠️ Create wishlist steps error:", e.message);
  }

  // =========================================================================
  // 2. DASHBOARD TABS & NOTIFICATION BELL
  // =========================================================================
  console.log("\n--- [Flow 2] Host Dashboard Tabs & Notifications ---");
  const dashPage = await hostContext.newPage();

  // Tab 1: Commitments / My Gifts
  await dashPage.goto(`${BASE_URL}/dashboard?tab=commitments`, { waitUntil: "networkidle", timeout: 25000 }).catch(async () => {
    await dashPage.goto(`${BASE_URL}/dashboard?tab=commitments`, { waitUntil: "domcontentloaded" });
  });
  await dashPage.waitForTimeout(1200);
  await dashPage.screenshot({
    path: path.join(OUTPUT_DIR, "09_Host_Logged_In/12_Dashboard_My_Gifts_Committed_Tab.png"),
    fullPage: true,
  });
  console.log("   ✅ Saved: 09_Host_Logged_In/12_Dashboard_My_Gifts_Committed_Tab.png");

  // Tab 2: Past Celebrations
  await dashPage.goto(`${BASE_URL}/dashboard?tab=past`, { waitUntil: "networkidle", timeout: 25000 }).catch(async () => {
    await dashPage.goto(`${BASE_URL}/dashboard?tab=past`, { waitUntil: "domcontentloaded" });
  });
  await dashPage.waitForTimeout(1200);
  await dashPage.screenshot({
    path: path.join(OUTPUT_DIR, "09_Host_Logged_In/13_Dashboard_Past_Celebrations_Tab.png"),
    fullPage: true,
  });
  console.log("   ✅ Saved: 09_Host_Logged_In/13_Dashboard_Past_Celebrations_Tab.png");

  // Tab 3: Notifications Centre
  await dashPage.goto(`${BASE_URL}/dashboard?tab=notifications`, { waitUntil: "networkidle", timeout: 25000 }).catch(async () => {
    await dashPage.goto(`${BASE_URL}/dashboard?tab=notifications`, { waitUntil: "domcontentloaded" });
  });
  await dashPage.waitForTimeout(1200);
  await dashPage.screenshot({
    path: path.join(OUTPUT_DIR, "09_Host_Logged_In/14_Dashboard_Notifications_Centre_Tab.png"),
    fullPage: true,
  });
  console.log("   ✅ Saved: 09_Host_Logged_In/14_Dashboard_Notifications_Centre_Tab.png");

  // Notification Bell Dropdown Popup
  try {
    const bellBtn = await dashPage.$('button:has(svg.lucide-bell)');
    if (bellBtn) {
      await bellBtn.click();
      await dashPage.waitForTimeout(800);
      await dashPage.screenshot({
        path: path.join(OUTPUT_DIR, "09_Host_Logged_In/15_Notifications_Bell_Dropdown_POPUP.png"),
        fullPage: false,
      });
      console.log("   ✅ Saved: 09_Host_Logged_In/15_Notifications_Bell_Dropdown_POPUP.png");
      await dashPage.keyboard.press("Escape");
    }
  } catch (e) {
    console.log("   ⚠️ Bell dropdown skipped:", e.message);
  }

  // =========================================================================
  // 3. MANAGE WISHLIST DEEP SECTIONS (Privacy Panel & Social Card Tab)
  // =========================================================================
  console.log("\n--- [Flow 3] Manage Wishlist Deep Panels ---");
  const managePage = await hostContext.newPage();
  await managePage.goto(`${BASE_URL}/dashboard/list/52d8c254-bfc8-4c54-ad55-23b29fff6cea`, {
    waitUntil: "networkidle",
    timeout: 25000,
  }).catch(async () => {
    await managePage.goto(`${BASE_URL}/dashboard/list/52d8c254-bfc8-4c54-ad55-23b29fff6cea`, { waitUntil: "domcontentloaded" });
  });
  await managePage.waitForTimeout(1500);

  // Social card tab in Share modal
  try {
    const shareBtn = await managePage.$('button:has-text("Share")');
    if (shareBtn) {
      await shareBtn.click();
      await managePage.waitForTimeout(600);
      const socialCardTab = await managePage.$('button:has-text("Social card")');
      if (socialCardTab) {
        await socialCardTab.click();
        await managePage.waitForTimeout(800);
        await managePage.screenshot({
          path: path.join(OUTPUT_DIR, "09_Host_Logged_In/17_Manage_Wishlist_Social_Card_Tab_POPUP.png"),
          fullPage: false,
        });
        console.log("   ✅ Saved: 09_Host_Logged_In/17_Manage_Wishlist_Social_Card_Tab_POPUP.png");
        await managePage.keyboard.press("Escape");
      }
    }
  } catch (e) {
    console.log("   ⚠️ Social card tab skipped:", e.message);
  }

  // Privacy & Passcode Panel
  try {
    const privacyHeading = await managePage.$('text="Privacy & access"');
    if (privacyHeading) {
      await privacyHeading.scrollIntoViewIfNeeded();
      await managePage.waitForTimeout(500);
      await managePage.screenshot({
        path: path.join(OUTPUT_DIR, "09_Host_Logged_In/16_Manage_Wishlist_Privacy_Panel.png"),
        fullPage: false,
      });
      console.log("   ✅ Saved: 09_Host_Logged_In/16_Manage_Wishlist_Privacy_Panel.png");
    }
  } catch (e) {
    console.log("   ⚠️ Privacy panel skipped:", e.message);
  }

  await hostContext.close();

  // =========================================================================
  // 4. EVENT PLANNER SETUP WIZARD (Steps 2, 3, 4, 5)
  // =========================================================================
  console.log("\n--- [Flow 4] Event Planner Setup Wizard Steps 2 to 5 ---");
  const publicContext = await browser.newContext(mobileOptions);
  const planSetupPage = await publicContext.newPage();

  await planSetupPage.goto(`${BASE_URL}/planner/new`, { waitUntil: "networkidle", timeout: 25000 }).catch(async () => {
    await planSetupPage.goto(`${BASE_URL}/planner/new`, { waitUntil: "domcontentloaded" });
  });
  await planSetupPage.waitForTimeout(1000);

  try {
    // Step 1: Select Birthday & enter name
    const bdayOption = await planSetupPage.$('button:has-text("Birthday")');
    if (bdayOption) await bdayOption.click();
    await planSetupPage.waitForTimeout(400);

    const nextBtn1 = await planSetupPage.$('button:has-text("Continue"), button:has-text("Next")');
    if (nextBtn1) {
      await nextBtn1.click();
      await planSetupPage.waitForTimeout(800);

      // Step 2: Date, City & Guest Count
      const dateInput = await planSetupPage.$('input[type="date"]');
      if (dateInput) {
        const futureDate = new Date(Date.now() + 60 * 86400000).toISOString().split("T")[0];
        await dateInput.fill(futureDate);
      }
      const cityInput = await planSetupPage.$('input[placeholder*="city" i], input[placeholder*="Chennai" i]');
      if (cityInput) await cityInput.fill("Chennai");

      const guestBtn = await planSetupPage.$('button:has-text("50–100"), button:has-text("25–50")');
      if (guestBtn) await guestBtn.click();

      await planSetupPage.waitForTimeout(500);
      await planSetupPage.screenshot({
        path: path.join(OUTPUT_DIR, "06_Event_Planner_Suite/05_Planner_Setup_Step2_Date_City_Guests.png"),
        fullPage: true,
      });
      console.log("   ✅ Saved: 06_Event_Planner_Suite/05_Planner_Setup_Step2_Date_City_Guests.png");

      // Step 3: Venue Type
      const nextBtn2 = await planSetupPage.$('button:has-text("Continue"), button:has-text("Next")');
      if (nextBtn2) {
        await nextBtn2.click();
        await planSetupPage.waitForTimeout(800);

        const venueOpt = await planSetupPage.$('button:has-text("Banquet Hall"), button:has-text("Hotel")');
        if (venueOpt) await venueOpt.click();

        await planSetupPage.waitForTimeout(500);
        await planSetupPage.screenshot({
          path: path.join(OUTPUT_DIR, "06_Event_Planner_Suite/06_Planner_Setup_Step3_Venue_Selection.png"),
          fullPage: true,
        });
        console.log("   ✅ Saved: 06_Event_Planner_Suite/06_Planner_Setup_Step3_Venue_Selection.png");

        // Step 4: Catering & Services
        const nextBtn3 = await planSetupPage.$('button:has-text("Continue"), button:has-text("Next")');
        if (nextBtn3) {
          await nextBtn3.click();
          await planSetupPage.waitForTimeout(800);

          await planSetupPage.screenshot({
            path: path.join(OUTPUT_DIR, "06_Event_Planner_Suite/07_Planner_Setup_Step4_Catering_And_Services.png"),
            fullPage: true,
          });
          console.log("   ✅ Saved: 06_Event_Planner_Suite/07_Planner_Setup_Step4_Catering_And_Services.png");

          // Step 5: Budget Calculator
          const nextBtn4 = await planSetupPage.$('button:has-text("Continue"), button:has-text("Next")');
          if (nextBtn4) {
            await nextBtn4.click();
            await planSetupPage.waitForTimeout(800);

            await planSetupPage.screenshot({
              path: path.join(OUTPUT_DIR, "06_Event_Planner_Suite/08_Planner_Setup_Step5_Budget_Estimator.png"),
              fullPage: true,
            });
            console.log("   ✅ Saved: 06_Event_Planner_Suite/08_Planner_Setup_Step5_Budget_Estimator.png");
          }
        }
      }
    }
  } catch (e) {
    console.log("   ⚠️ Planner setup wizard error:", e.message);
  }

  // =========================================================================
  // 5. PUBLIC WISHLIST CHEER BOARD WALL
  // =========================================================================
  console.log("\n--- [Flow 5] Public Wishlist Festive Cheer Board ---");
  try {
    await planSetupPage.goto(`${BASE_URL}/w/st3xgqid`, { waitUntil: "networkidle", timeout: 25000 }).catch(async () => {
      await planSetupPage.goto(`${BASE_URL}/w/st3xgqid`, { waitUntil: "domcontentloaded" });
    });
    await planSetupPage.waitForTimeout(1500);

    const cheerSection = await planSetupPage.$('text="Cheer board"');
    if (cheerSection) {
      await cheerSection.scrollIntoViewIfNeeded();
      await planSetupPage.waitForTimeout(600);
      await planSetupPage.screenshot({
        path: path.join(OUTPUT_DIR, "03_Guest_Wishlist_And_Modals/06_Wishlist_Cheer_Board_Wall.png"),
        fullPage: false,
      });
      console.log("   ✅ Saved: 03_Guest_Wishlist_And_Modals/06_Wishlist_Cheer_Board_Wall.png");
    }
  } catch (e) {
    console.log("   ⚠️ Cheer board snap skipped:", e.message);
  }

  await publicContext.close();
  await browser.close();

  console.log("\n🎉 ALL ADDITIONAL DEEP FLOWS CAPTURED SUCCESSFULLY!");
}

run().catch((e) => {
  console.error("Fatal error:", e);
  process.exit(1);
});
