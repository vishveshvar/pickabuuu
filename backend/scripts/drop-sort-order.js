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
    console.log('Dropping sort_order column from blog_posts...');
    await connection.execute('ALTER TABLE blog_posts DROP COLUMN sort_order;');
    console.log('Success!');
  } catch (err) {
    console.error('Error dropping column:', err);
  } finally {
    await connection.end();
  }
}

run();
