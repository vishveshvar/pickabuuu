import { chromium } from "playwright";
import fs from "fs";
import path from "path";

const BASE_URL = "http://localhost:8080";
const OUTPUT_DIR = path.resolve("..", "app_design_screenshots");

// Ensure directory structure
const subdirs = [
  "01_Public_Marketing_Pages",
  "02_Celebration_Occasions_Hub",
  "03_Guest_Wishlist_And_Modals",
  "04_Auth_And_User_Onboarding",
  "05_Wishlist_Creation_And_Host_Flow",
  "06_Event_Planner_Suite",
  "07_Vendor_Marketplace",
  "08_Legal_And_Support"
];

for (const sub of subdirs) {
  fs.mkdirSync(path.join(OUTPUT_DIR, sub), { recursive: true });
}

async function run() {
  console.log("🚀 Launching Chrome for Full-App Mobile UI Screenshots...");
  const browser = await chromium.launch({
    channel: "chrome",
    headless: true,
  });

  // Emulate modern mobile device (iPhone 14/15 size: 390x844 with Retina 2x scale)
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
    userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 16_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/16.6 Mobile/15E148 Safari/604.1",
  });

  const page = await context.newPage();

  async function snap(relPath, filename, fullPage = true) {
    const savePath = path.join(OUTPUT_DIR, filename);
    console.log(`📸 Capturing: ${filename}...`);
    try {
      if (relPath) {
        await page.goto(`${BASE_URL}${relPath}`, { waitUntil: "networkidle", timeout: 25000 }).catch(async () => {
          await page.goto(`${BASE_URL}${relPath}`, { waitUntil: "domcontentloaded" });
        });
        await page.waitForTimeout(1000);
      }
      await page.screenshot({ path: savePath, fullPage });
      console.log(`   ✅ Saved: ${filename}`);
    } catch (err) {
      console.error(`   ❌ Failed on ${filename}:`, err.message);
    }
  }

  // ── 01. Public Marketing Pages ──────────────────────────────────────────
  await snap("/", "01_Public_Marketing_Pages/01_Homepage_Full.png");
  
  // Mobile Navigation Drawer Popup
  try {
    await page.goto(`${BASE_URL}/`, { waitUntil: "domcontentloaded" });
    await page.waitForTimeout(800);
    const menuBtn = await page.$('button[aria-label*="menu" i], button:has(svg.lucide-menu), button:has(svg.lucide-align-right)');
    if (menuBtn) {
      await menuBtn.click();
      await page.waitForTimeout(600);
      await snap(null, "01_Public_Marketing_Pages/01b_Homepage_Mobile_Menu_Drawer_POPUP.png", false);
    }
  } catch (e) {
    console.log("   ⚠️ Menu drawer snap skipped:", e.message);
  }

  await snap("/discover", "01_Public_Marketing_Pages/02_Discover_Wishlists_Full.png");
  
  // Discover Filters Modal Popup
  try {
    await page.goto(`${BASE_URL}/discover`, { waitUntil: "domcontentloaded" });
    await page.waitForTimeout(1000);
    const filterBtn = await page.$('button:has-text("Filters")');
    if (filterBtn) {
      await filterBtn.click();
      await page.waitForTimeout(600);
      await snap(null, "01_Public_Marketing_Pages/02b_Discover_Filters_Drawer_POPUP.png", false);
    }
  } catch (e) {
    console.log("   ⚠️ Discover filter modal snap skipped:", e.message);
  }

  await snap("/how-it-works", "01_Public_Marketing_Pages/03_How_It_Works_Full.png");
  await snap("/gifting-trends-india", "01_Public_Marketing_Pages/04_Gifting_Trends_India_Full.png");
  await snap("/gift-registry-guide", "01_Public_Marketing_Pages/05_Gift_Registry_Guide_Glossary_Full.png");
  await snap("/compare", "01_Public_Marketing_Pages/06_Compare_Alternatives_Full.png");
  await snap("/pricing", "01_Public_Marketing_Pages/07_Pricing_0_Percent_Fee_Full.png");
  await snap("/reviews", "01_Public_Marketing_Pages/08_Customer_Reviews_Testimonials_Full.png");
  await snap("/about", "01_Public_Marketing_Pages/09_About_Our_Story_Full.png");
  await snap("/careers", "01_Public_Marketing_Pages/10_Careers_Jobs_Full.png");
  await snap("/blog", "01_Public_Marketing_Pages/11_Blog_Directory_Full.png");
  await snap("/blog/how-to-create-perfect-wedding-wishlist-india", "01_Public_Marketing_Pages/12_Blog_Article_Detail_Full.png");

  // ── 02. Celebrations & Occasions Hub ────────────────────────────────────
  await snap("/occasions", "02_Celebration_Occasions_Hub/01_All_Occasions_Directory_Full.png");
  
  // Occasion Search Filtered View
  try {
    await page.goto(`${BASE_URL}/occasions`, { waitUntil: "domcontentloaded" });
    await page.waitForTimeout(800);
    const searchInput = await page.$('input[placeholder*="Search celebrations"]');
    if (searchInput) {
      await searchInput.fill("Diwali");
      await page.waitForTimeout(500);
      await snap(null, "02_Celebration_Occasions_Hub/01b_Occasions_Live_Search_Filter_UI.png", false);
    }
  } catch (e) {
    console.log("   ⚠️ Occasion search snap skipped:", e.message);
  }

  await snap("/occasions/wedding", "02_Celebration_Occasions_Hub/02_Wedding_Occasion_Landing_Full.png");
  await snap("/occasions/baby-shower", "02_Celebration_Occasions_Hub/03_Baby_Shower_Occasion_Landing_Full.png");
  await snap("/occasions/housewarming", "02_Celebration_Occasions_Hub/04_Housewarming_Griha_Pravesh_Landing_Full.png");
  await snap("/occasions/birthday", "02_Celebration_Occasions_Hub/05_Birthday_Occasion_Landing_Full.png");
  await snap("/occasions/anniversary", "02_Celebration_Occasions_Hub/06_Anniversary_Occasion_Landing_Full.png");

  // ── 03. Guest Public Wishlist & Gifting Modals ──────────────────────────
  await snap("/w/jaqpw7t7", "03_Guest_Wishlist_And_Modals/01_Public_Wishlist_Guest_View_Full.png");

  // Gift Commit Modal ("I want to gift this" Popup)
  try {
    await page.goto(`${BASE_URL}/w/jaqpw7t7`, { waitUntil: "domcontentloaded" });
    await page.waitForTimeout(1200);
    const giftBtn = await page.$('button:has-text("Gift this"), button:has-text("I want to gift"), button:has(svg.lucide-heart)');
    if (giftBtn) {
      await giftBtn.click();
      await page.waitForTimeout(800);
      await snap(null, "03_Guest_Wishlist_And_Modals/02_Gift_Commit_Confirmation_MODAL_POPUP.png", false);
    }
  } catch (e) {
    console.log("   ⚠️ Gift modal snap skipped:", e.message);
  }

  // Share Wishlist Modal Popup
  try {
    await page.goto(`${BASE_URL}/w/jaqpw7t7`, { waitUntil: "domcontentloaded" });
    await page.waitForTimeout(1000);
    const shareBtn = await page.$('button:has-text("Share"), button:has(svg.lucide-share-2), button:has(svg.lucide-share)');
    if (shareBtn) {
      await shareBtn.click();
      await page.waitForTimeout(600);
      await snap(null, "03_Guest_Wishlist_And_Modals/03_Share_Wishlist_QR_WhatsApp_MODAL_POPUP.png", false);
    }
  } catch (e) {
    console.log("   ⚠️ Share modal snap skipped:", e.message);
  }

  // Report Wishlist Modal Popup
  try {
    await page.goto(`${BASE_URL}/w/jaqpw7t7`, { waitUntil: "domcontentloaded" });
    await page.waitForTimeout(1000);
    const reportBtn = await page.$('button:has-text("Report this wishlist"), a:has-text("Report this wishlist")');
    if (reportBtn) {
      await reportBtn.click();
      await page.waitForTimeout(600);
      await snap(null, "03_Guest_Wishlist_And_Modals/04_Report_Wishlist_Safety_MODAL_POPUP.png", false);
    }
  } catch (e) {
    console.log("   ⚠️ Report modal snap skipped:", e.message);
  }

  // ── 04. Auth & User Onboarding ──────────────────────────────────────────
  await snap("/auth?mode=signin", "04_Auth_And_User_Onboarding/01_Login_Sign_In_Screen_Full.png");
  await snap("/auth?mode=signup", "04_Auth_And_User_Onboarding/02_Register_Sign_Up_Screen_Full.png");
  await snap("/forgot-password", "04_Auth_And_User_Onboarding/03_Forgot_Password_Screen_Full.png");
  await snap("/reset-password", "04_Auth_And_User_Onboarding/04_Reset_Password_Screen_Full.png");
  await snap("/credits", "04_Auth_And_User_Onboarding/05_Credits_Referral_Rewards_Full.png");

  // ── 05. Wishlist Creation & Host Flow ───────────────────────────────────
  await snap("/create", "05_Wishlist_Creation_And_Host_Flow/01_Create_Wishlist_Step1_Full.png");
  await snap("/create?occasion=wedding", "05_Wishlist_Creation_And_Host_Flow/02_Create_Wishlist_Preselected_Wedding_Full.png");
  await snap("/dashboard", "05_Wishlist_Creation_And_Host_Flow/03_Host_Dashboard_Full.png");
  await snap("/my-lists", "05_Wishlist_Creation_And_Host_Flow/04_My_Saved_Wishlists_Full.png");

  // ── 06. Event Planner Suite ─────────────────────────────────────────────
  await snap("/planner", "06_Event_Planner_Suite/01_Event_Planner_Home_Full.png");
  await snap("/planner/new", "06_Event_Planner_Suite/02_Event_Planner_Setup_Step_Full.png");

  // ── 07. Vendor Marketplace ──────────────────────────────────────────────
  await snap("/vendors", "07_Vendor_Marketplace/01_Vendor_Marketplace_Home_Full.png");
  await snap("/vendors/all", "07_Vendor_Marketplace/02_Vendor_Directory_All_Vendors_Full.png");
  await snap("/vendors/register", "07_Vendor_Marketplace/03_Vendor_Partner_Registration_Full.png");
  await snap("/vendor/login", "07_Vendor_Marketplace/04_Vendor_Portal_Login_Full.png");
  await snap("/vendor/pricing", "07_Vendor_Marketplace/05_Vendor_Pricing_And_Plans_Full.png");

  // ── 08. Legal & Support ─────────────────────────────────────────────────
  await snap("/privacy", "08_Legal_And_Support/01_Privacy_Policy_Full.png");
  await snap("/terms", "08_Legal_And_Support/02_Terms_And_Agreement_Full.png");
  await snap("/grievance", "08_Legal_And_Support/03_Grievance_Redressal_Support_Full.png");
  await snap("/404", "08_Legal_And_Support/04_404_Not_Found_Screen_Full.png");

  await browser.close();
  console.log("\n🎉 ALL SCREENSHOTS CAPTURED SUCCESSFULLY!");
  console.log(`📁 Files saved in: ${OUTPUT_DIR}`);
}

run().catch((e) => {
  console.error("Fatal run error:", e);
  process.exit(1);
});
