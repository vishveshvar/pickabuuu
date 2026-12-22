import db from "../src/db";

async function run() {
  try {
    const [rows]: any = await db.query("SELECT id, event_name, event_type, event_type_custom, testimonial_text FROM wishlists");
    console.log("All wishlists:", rows);
  } catch (e) {
    console.error(e);
  } finally {
    process.exit();
  }
}
run();
