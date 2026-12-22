import db from "../src/db";

async function run() {
  try {
    const [rows]: any = await db.query("SELECT id, event_name, testimonial_text FROM wishlists WHERE testimonial_text IS NOT NULL");
    console.log("Wishlists with testimonials:", rows);
  } catch (e) {
    console.error(e);
  } finally {
    process.exit();
  }
}
run();
