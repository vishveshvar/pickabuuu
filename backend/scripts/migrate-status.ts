import dotenv from "dotenv";
import path from "path";
dotenv.config({ path: path.join(__dirname, "../.env") });

import db from "../src/db";

async function main() {
  try {
    console.log("Adding status column to users table...");
    await db.query(`ALTER TABLE users ADD COLUMN status ENUM('active', 'suspended', 'banned') NOT NULL DEFAULT 'active'`);
    console.log("Column added successfully!");
  } catch (error: any) {
    if (error.code === 'ER_DUP_FIELDNAME') {
      console.log("Column 'status' already exists in 'users' table.");
    } else {
      console.error("Error adding column:", error.message);
    }
  } finally {
    process.exit(0);
  }
}

main();
