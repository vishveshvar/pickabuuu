import mysql from "mysql2/promise";
import dotenv from "dotenv";
import path from "path";

// Load .env from the backend root regardless of the process working directory,
// so the server connects correctly even when launched from another folder.
dotenv.config({ path: path.resolve(__dirname, "../.env") });
dotenv.config();

const pool = mysql.createPool({
  host: process.env.DB_HOST || "localhost",
  port: Number(process.env.DB_PORT) || 3306,
  database: process.env.DB_NAME,
  user: process.env.DB_USER,
  password: process.env.DB_PASS,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  timezone: "Z",
});

export default pool;
