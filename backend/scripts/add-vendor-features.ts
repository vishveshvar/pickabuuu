import db from "../src/db";

async function run() {
  try {
    await db.query(`ALTER TABLE vendors ADD COLUMN gallery_urls TEXT DEFAULT NULL;`);
    console.log("Added gallery_urls");
  } catch (e: any) { console.log(e.message); }

  try {
    await db.query(`ALTER TABLE vendors ADD COLUMN profile_views INT DEFAULT 0;`);
    console.log("Added profile_views");
  } catch (e: any) { console.log(e.message); }

  try {
    await db.query(`ALTER TABLE vendors ADD COLUMN accepting_leads BOOLEAN DEFAULT 1;`);
    console.log("Added accepting_leads");
  } catch (e: any) { console.log(e.message); }

  process.exit(0);
}

run();
