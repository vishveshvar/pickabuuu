import db from "../src/db";

async function run() {
  try {
    const [rows]: any = await db.query("SELECT id, event_name, wishmaker_message, testimonial_text FROM wishlists WHERE event_name = 'OFFX'");
    console.log("OFFX:", rows);
  } catch (e) {
    console.error(e);
  } finally {
    process.exit();
  }
}
run();
