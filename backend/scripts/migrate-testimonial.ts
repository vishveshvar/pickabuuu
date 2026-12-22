import dotenv from "dotenv";
import mysql from "mysql2/promise";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, "../.env") });

async function run() {
  const pool = mysql.createPool({
    host: process.env.DB_HOST || "localhost",
    port: Number(process.env.DB_PORT) || 3306,
    database: process.env.DB_NAME,
    user: process.env.DB_USER,
    password: process.env.DB_PASS,
  });

  try {
    await pool.query("ALTER TABLE wishlists ADD COLUMN testimonial_private TINYINT(1) NOT NULL DEFAULT 0;");
    console.log("Migration successful");
  } catch (e: any) {
    if (e.code === "ER_DUP_FIELDNAME") {
      console.log("Column already exists, ignoring.");
    } else {
      console.error(e);
    }
  } finally {
    await pool.end();
  }
}

run();
