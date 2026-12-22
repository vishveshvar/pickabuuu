const bcrypt = require('bcryptjs');
const mysql = require('mysql2/promise');
require('dotenv').config();

async function run() {
  const db = await mysql.createConnection({
    host: process.env.DB_HOST || '127.0.0.1',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'pickabuuu',
    port: parseInt(process.env.DB_PORT || '3306')
  });

  const hash = await bcrypt.hash('admin123', 10);
  
  const [result] = await db.execute('UPDATE vendors SET password_hash = ? WHERE password_hash IS NULL', [hash]);
  console.log(`Updated ${result.affectedRows} vendors with default password "admin123"`);
  
  await db.end();
}

run().catch(console.error);
