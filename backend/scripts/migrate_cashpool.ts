import pool from "../src/db";

async function run() {
  try {
    console.log("Adding columns upi_id, upi_qr_url, host_phone to wishlists...");
    await pool.query(`
      ALTER TABLE wishlists
      ADD COLUMN upi_id VARCHAR(255) DEFAULT NULL,
      ADD COLUMN upi_qr_url TEXT DEFAULT NULL,
      ADD COLUMN host_phone VARCHAR(30) DEFAULT NULL;
    `);
    console.log("Migration successful!");
  } catch (err: any) {
    if (err.code === 'ER_DUP_FIELDNAME') {
      console.log("Columns already exist.");
    } else {
      console.error("Error migrating:", err);
    }
  } finally {
    process.exit(0);
  }
}

run();
