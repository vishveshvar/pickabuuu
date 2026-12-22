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

// Tokens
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

// Ensure directory structure
const subdirs = [
  "01_Public_Marketing_Pages",
  "02_Celebration_Occasions_Hub",
  "03_Guest_Wishlist_And_Modals",
  "04_Auth_And_User_Onboarding",
  "05_Wishlist_Creation_And_Host_Flow",
  "06_Event_Planner_Suite",
  "07_Vendor_Marketplace",
  "08_Legal_And_Support",
  "09_Host_Logged_In",
];

for (const sub of subdirs) {
  fs.mkdirSync(path.join(OUTPUT_DIR, sub), { recursive: true });
}

async function run() {
  console.log("🚀 Launching Chrome for Batch 2 Mobile UI Screenshots...");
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

  async function takeSnap(page, relPath, filename, fullPage = true) {
    const savePath = path.join(OUTPUT_DIR, filename);
    console.log(`📸 Capturing: ${filename}...`);
    try {
      if (relPath) {
        await page.goto(`${BASE_URL}${relPath}`, {
          waitUntil: "networkidle",
          timeout: 25000,
        }).catch(async () => {
          await page.goto(`${BASE_URL}${relPath}`, { waitUntil: "domcontentloaded" });
        });
        await page.waitForTimeout(1200);
      }
      await page.screenshot({ path: savePath, fullPage });
      console.log(`   ✅ Saved: ${filename}`);
    } catch (err) {
      console.error(`   ❌ Failed on ${filename}:`, err.message);
    }
  }

  // =========================================================================
  // SECTION 1: LOGGED-IN HOST WORKFLOW & MODALS (Jayaraman)
  // =========================================================================
  console.log("\n--- [Section 1] Host Logged-in Screens & Modals ---");
  const hostContext = await browser.newContext(mobileOptions);
  await hostContext.addInitScript((token) => {
    localStorage.setItem("pickabuuu_token", token);
  }, hostToken);

  const hostPage = await hostContext.newPage();

  // 1. Host Dashboard
  await takeSnap(hostPage, "/dashboard", "09_Host_Logged_In/01_Host_Dashboard_Active_Lists.png");

  // 2. My Lists Management
  await takeSnap(hostPage, "/my-lists", "09_Host_Logged_In/02_My_Lists_Management.png");

  // 3. User Profile & Settings
  await takeSnap(hostPage, "/profile", "09_Host_Logged_In/03_User_Profile_And_Security_Settings.png");

  // 4. Manage Wishlist (real items)
  await takeSnap(
    hostPage,
    "/dashboard/list/52d8c254-bfc8-4c54-ad55-23b29fff6cea",
    "09_Host_Logged_In/04_Manage_Wishlist_Main_View.png"
  );

  // 5. Add Item Modal POPUP
  try {
    const addBtn = await hostPage.$(
      'button:has-text("+ Add wish"), button:has-text("Add wish"), button:has-text("+ Add a wish"), button:has-text("Add your first wish")'
    );
    if (addBtn) {
      await addBtn.click();
      await hostPage.waitForTimeout(800);
      await takeSnap(hostPage, null, "09_Host_Logged_In/05_Add_Item_Modal_POPUP.png", false);
      await hostPage.keyboard.press("Escape");
      await hostPage.waitForTimeout(400);
    }
  } catch (e) {
    console.log("   ⚠️ Add item popup skipped:", e.message);
  }

  // 6. Edit Item Modal POPUP
  try {
    const editBtn = await hostPage.$('button[title="Edit wish"]');
    if (editBtn) {
      await editBtn.click();
      await hostPage.waitForTimeout(800);
      await takeSnap(hostPage, null, "09_Host_Logged_In/06_Edit_Item_Modal_POPUP.png", false);
      await hostPage.keyboard.press("Escape");
      await hostPage.waitForTimeout(400);
    }
  } catch (e) {
    console.log("   ⚠️ Edit item popup skipped:", e.message);
  }

  // 7. Delete Item Confirmation POPUP
  try {
    const delBtn = await hostPage.$('button[title="Delete wish"]');
    if (delBtn) {
      await delBtn.click();
      await hostPage.waitForTimeout(800);
      await takeSnap(hostPage, null, "09_Host_Logged_In/07_Delete_Item_Confirmation_POPUP.png", false);
      await hostPage.keyboard.press("Escape");
      await hostPage.waitForTimeout(400);
    }
  } catch (e) {
    console.log("   ⚠️ Delete confirmation popup skipped:", e.message);
  }

  // 8. Edit Details Modal POPUP
  try {
    const editDetailsBtn = await hostPage.$('button:has-text("Edit details")');
    if (editDetailsBtn) {
      await editDetailsBtn.click();
      await hostPage.waitForTimeout(800);
      await takeSnap(hostPage, null, "09_Host_Logged_In/08_Edit_Event_Details_Modal_POPUP.png", false);
      await hostPage.keyboard.press("Escape");
      await hostPage.waitForTimeout(400);
    }
  } catch (e) {
    console.log("   ⚠️ Edit details popup skipped:", e.message);
  }

  // 9. Host Share Modal POPUP
  try {
    const shareBtn = await hostPage.$('button:has-text("Share")');
    if (shareBtn) {
      await shareBtn.click();
      await hostPage.waitForTimeout(800);
      await takeSnap(hostPage, null, "09_Host_Logged_In/09_Share_Wishlist_Host_Modal_POPUP.png", false);
      await hostPage.keyboard.press("Escape");
      await hostPage.waitForTimeout(400);
    }
  } catch (e) {
    console.log("   ⚠️ Host share popup skipped:", e.message);
  }

  // 10. Co-Hosts Panel
  try {
    const cohostsSection = await hostPage.$('text="Co-hosts"');
    if (cohostsSection) {
      await cohostsSection.scrollIntoViewIfNeeded();
      await hostPage.waitForTimeout(500);
      await takeSnap(hostPage, null, "09_Host_Logged_In/10_CoHosts_Panel.png", false);
    }
  } catch (e) {
    console.log("   ⚠️ Co-hosts panel skipped:", e.message);
  }

  // 11. Commitments Tracking Panel
  try {
    const commSection = await hostPage.$('text="Gifts incoming"');
    if (commSection) {
      await commSection.scrollIntoViewIfNeeded();
      await hostPage.waitForTimeout(500);
      await takeSnap(hostPage, null, "09_Host_Logged_In/11_Commitments_Tracking_Panel.png", false);
    }
  } catch (e) {
    console.log("   ⚠️ Commitments panel skipped:", e.message);
  }

  await hostContext.close();

  // =========================================================================
  // SECTION 2: EVENT PLANNER DEEP SUITE (Owner & Public View)
  // =========================================================================
  console.log("\n--- [Section 2] Event Planner Deep Suite ---");
  const plannerContext = await browser.newContext(mobileOptions);
  await plannerContext.addInitScript((token) => {
    localStorage.setItem("pickabuuu_token", token);
  }, plannerToken);

  const plannerPage = await plannerContext.newPage();
  await takeSnap(
    plannerPage,
    "/planner/birthday-r-bday-48c3k0",
    "06_Event_Planner_Suite/03_Planner_Detail_Dashboard_Full.png"
  );
  await plannerContext.close();

  // Public Plan View
  const publicContext = await browser.newContext(mobileOptions);
  const publicPage = await publicContext.newPage();
  await takeSnap(
    publicPage,
    "/plan/birthday-r-bday-48c3k0",
    "06_Event_Planner_Suite/04_Plan_Public_Guest_View_Full.png"
  );

  // =========================================================================
  // SECTION 3: VENDOR PORTAL (Authenticated) & MARKETPLACE DEEP
  // =========================================================================
  console.log("\n--- [Section 3] Vendor Portal & Marketplace ---");
  const vendorContext = await browser.newContext(mobileOptions);
  await vendorContext.addInitScript((token) => {
    localStorage.setItem("pickabuuu_vendor_token", token);
  }, vendorToken);

  const vendorPage = await vendorContext.newPage();
  await takeSnap(vendorPage, "/vendor/dashboard", "07_Vendor_Marketplace/08_Vendor_Portal_Dashboard_Full.png");
  await takeSnap(vendorPage, "/vendor/subscription", "07_Vendor_Marketplace/09_Vendor_Subscription_Management_Full.png");
  await takeSnap(vendorPage, "/vendor/my-profile", "07_Vendor_Marketplace/10_Vendor_My_Profile_Editor_Full.png");
  await vendorContext.close();

  // Public Vendor Marketplace Pages
  await takeSnap(publicPage, "/vendors/brownie-brown-loog8", "07_Vendor_Marketplace/06_Public_Vendor_Profile_Detail_Full.png");
  await takeSnap(publicPage, "/vendors/agreement", "07_Vendor_Marketplace/07_Vendor_Agreement_Doc_Full.png");
  await takeSnap(publicPage, "/vendor/forgot-password", "07_Vendor_Marketplace/11_Vendor_Forgot_Password_Screen_Full.png");
  await takeSnap(publicPage, "/vendor/access", "07_Vendor_Marketplace/12_Vendor_Access_Screen_Full.png");
  await takeSnap(publicPage, "/vendor/success-stories", "07_Vendor_Marketplace/13_Vendor_Success_Stories_Full.png");
  await takeSnap(publicPage, "/vendor/help", "07_Vendor_Marketplace/14_Vendor_Help_FAQ_Full.png");
  await takeSnap(publicPage, "/vendor/about", "07_Vendor_Marketplace/15_Vendor_About_Pickabuuu_Full.png");
  await takeSnap(publicPage, "/vendor/blog", "07_Vendor_Marketplace/16_Vendor_Blog_Hub_Full.png");
  await takeSnap(publicPage, "/vendor/privacy", "07_Vendor_Marketplace/17_Vendor_Privacy_Full.png");
  await takeSnap(publicPage, "/vendor/terms", "07_Vendor_Marketplace/18_Vendor_Terms_Full.png");

  // =========================================================================
  // SECTION 4: INDIAN CULTURAL OCCASIONS LANDINGS
  // =========================================================================
  console.log("\n--- [Section 4] Indian Cultural Occasions Landings ---");
  await takeSnap(publicPage, "/occasions/diwali", "02_Celebration_Occasions_Hub/07_Diwali_Festival_Landing_Full.png");
  await takeSnap(publicPage, "/occasions/seemantham-valaikappu", "02_Celebration_Occasions_Hub/08_Seemantham_Valaikappu_Landing_Full.png");
  await takeSnap(publicPage, "/occasions/engagement-roka", "02_Celebration_Occasions_Hub/09_Engagement_Roka_Landing_Full.png");
  await takeSnap(publicPage, "/occasions/naming-ceremony-naamkaran", "02_Celebration_Occasions_Hub/10_Naming_Ceremony_Naamkaran_Landing_Full.png");
  await takeSnap(publicPage, "/occasions/first-birthday", "02_Celebration_Occasions_Hub/11_First_Birthday_Landing_Full.png");
  await takeSnap(publicPage, "/occasions/godh-bharai", "02_Celebration_Occasions_Hub/12_Godh_Bharai_Landing_Full.png");
  await takeSnap(publicPage, "/occasions/haldi-ceremony", "02_Celebration_Occasions_Hub/13_Haldi_Ceremony_Landing_Full.png");
  await takeSnap(publicPage, "/occasions/mehendi-ceremony", "02_Celebration_Occasions_Hub/14_Mehendi_Ceremony_Landing_Full.png");
  await takeSnap(publicPage, "/occasions/wedding-anniversary", "02_Celebration_Occasions_Hub/15_Wedding_Anniversary_Landing_Full.png");
  await takeSnap(publicPage, "/occasions/annaprashan-first-rice", "02_Celebration_Occasions_Hub/16_Annaprashan_First_Rice_Landing_Full.png");

  // =========================================================================
  // SECTION 5: AUTH & BRAND STORE
  // =========================================================================
  console.log("\n--- [Section 5] Extra Auth & Brand Store ---");
  await takeSnap(publicPage, "/verify-email", "04_Auth_And_User_Onboarding/06_Verify_Email_Screen_Full.png");
  await takeSnap(publicPage, "/brands/amazon", "01_Public_Marketing_Pages/13_Partner_Store_Amazon_Landing_Full.png");

  // =========================================================================
  // SECTION 6: GUEST WISHLIST DELIVERY ADDRESS MODAL
  // =========================================================================
  console.log("\n--- [Section 6] Guest Wishlist Delivery Address Modal ---");
  try {
    await publicPage.goto(`${BASE_URL}/w/st3xgqid`, { waitUntil: "domcontentloaded" });
    await publicPage.waitForTimeout(1200);
    const addrBtn = await publicPage.$(
      'button:has-text("Request Delivery Address"), button:has-text("Ship to host"), button:has(svg.lucide-map-pin)'
    );
    if (addrBtn) {
      await addrBtn.click();
      await publicPage.waitForTimeout(800);
      await takeSnap(publicPage, null, "03_Guest_Wishlist_And_Modals/05_Delivery_Address_Request_MODAL_POPUP.png", false);
    }
  } catch (e) {
    console.log("   ⚠️ Guest address modal skipped:", e.message);
  }

  await publicContext.close();
  await browser.close();

  console.log("\n🎉 ALL REMAINING SCREENSHOTS CAPTURED SUCCESSFULLY!");
  console.log(`📁 Files saved in: ${OUTPUT_DIR}`);
}

run().catch((e) => {
  console.error("Fatal run error:", e);
  process.exit(1);
});
