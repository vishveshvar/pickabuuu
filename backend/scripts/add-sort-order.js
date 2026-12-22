import mysql from 'mysql2/promise';
import dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: path.resolve(process.cwd(), '.env') });

async function run() {
  const connection = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '25/03/2006',
    database: process.env.DB_NAME || 'pickabuuu'
  });

  try {
    console.log('Adding sort_order column to blog_posts...');
    await connection.execute('ALTER TABLE blog_posts ADD COLUMN sort_order INT DEFAULT 0;');
    console.log('Success!');
  } catch (err) {
    if (err.code === 'ER_DUP_FIELDNAME') {
      console.log('Column sort_order already exists, skipping.');
    } else {
      console.error('Error adding column:', err);
    }
  } finally {
    await connection.end();
  }
}

run();
