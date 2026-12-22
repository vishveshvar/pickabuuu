import bcrypt from 'bcryptjs';
import db from '../src/db';

async function run() {
  try {
    const hash = await bcrypt.hash('admin123', 10);
    const [result] = await db.query('UPDATE vendors SET password_hash = ? WHERE password_hash IS NULL', [hash]) as any;
    console.log(`Updated ${result.affectedRows} vendors with default password "admin123"`);
  } catch (err) {
    console.error(err);
  } finally {
    process.exit(0);
  }
}

run();
