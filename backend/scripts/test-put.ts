import db from "../src/db";

async function run() {
  try {
    const [rows]: any = await db.query("SELECT * FROM wishlists WHERE event_name = 'OFFX'");
    const w = rows[0];
    console.log("OFFX wishlist:", w);
    
    // Simulate the PUT request logic
    const reqBody = {
      credit_awarded: true,
      testimonial_text: "My test testimonial for OFFX!"
    };

    const parsed = { success: true, data: { testimonial_text: reqBody.testimonial_text } };
    
    const fields = parsed.data as Record<string, any>;
    const sets = Object.keys(fields).map(k => `${k} = ?`).join(", ");
    const vals = [...Object.values(fields), w.id];
    
    console.log("Sets:", sets);
    console.log("Vals:", vals);
    
    if (sets) {
      await db.query(`UPDATE wishlists SET ${sets} WHERE id = ?`, vals);
      console.log("Updated testimonial!");
    }
    
    if (reqBody.credit_awarded === true && !w.credit_awarded) {
      const [receivedItems]: any = await db.query(
        "SELECT id FROM wish_items WHERE wishlist_id = ? AND status = 'received' LIMIT 1",
        [w.id]
      );
      console.log("Received items:", receivedItems);
      if (receivedItems.length > 0) {
        await db.query("UPDATE wishlists SET credit_awarded = 1 WHERE id = ?", [w.id]);
        console.log("Updated credit_awarded to 1!");
      } else {
        console.log("No received items found!");
      }
    }
  } catch (e) {
    console.error(e);
  } finally {
    process.exit();
  }
}
run();
