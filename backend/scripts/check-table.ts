import db from "../src/db";

async function run() {
  try {
    const [rows]: any = await db.query("DESCRIBE credit_transactions");
    console.log("Columns:", rows.map((r: any) => r.Field));
  } catch (e) {
    console.error(e);
  } finally {
    process.exit();
  }
}
run();
