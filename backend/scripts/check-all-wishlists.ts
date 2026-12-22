import db from "../src/db";

async function run() {
  try {
    const [rows]: any = await db.query("SELECT id, event_name, event_type, testimonial_text FROM wishlists");
    console.log("All Wishlists Details:", rows);
  } catch (e) {
    console.error(e);
  } finally {
    process.exit();
  }
}
run();
