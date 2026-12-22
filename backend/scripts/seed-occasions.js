// Seeds the `occasions` table with Pickabuuu's default occasion list (the set the
// wishlist "Choose your occasion" picker used before occasions became admin-managed).
//
// Runs on every container start via migrate.js, but ONLY seeds when the table is
// EMPTY — so it restores defaults on a fresh DB and never overwrites occasions the
// admin has since edited/added/removed. Idempotent and safe to re-run.
const path = require("path");
require("dotenv").config({ path: path.resolve(__dirname, "../.env") });
const mysql = require("mysql2/promise");
const { randomUUID } = require("crypto");

const OCCASIONS = [
  // Personal
  { value: "birthday", label: "Birthday", group: "Personal", themePrimary: "338 100% 71%", themeBg: "338 100% 98%" },
  { value: "milestone_birthday", label: "Milestone Birthday (40, 50, 60)", group: "Personal", themePrimary: "338 100% 71%", themeBg: "338 100% 98%" },
  { value: "first_birthday", label: "First Birthday", group: "Personal", themePrimary: "338 100% 71%", themeBg: "338 100% 98%" },
  { value: "anniversary", label: "Wedding Anniversary", group: "Personal", themePrimary: "340 60% 58%", themeBg: "340 60% 97%" },
  { value: "just_because", label: "Just Because", group: "Personal", themePrimary: "262 45% 55%", themeBg: "262 60% 97%" },
  // Wedding & engagement
  { value: "engagement", label: "Engagement / Roka", group: "Wedding", themePrimary: "40 50% 55%", themeBg: "40 55% 97%" },
  { value: "haldi", label: "Haldi Ceremony", group: "Wedding", themePrimary: "40 80% 55%", themeBg: "40 60% 97%" },
  { value: "mehendi", label: "Mehendi Ceremony", group: "Wedding", themePrimary: "100 35% 40%", themeBg: "100 35% 97%" },
  { value: "sangeet", label: "Sangeet", group: "Wedding", themePrimary: "320 60% 55%", themeBg: "320 50% 97%" },
  { value: "wedding", label: "Wedding", group: "Wedding", themePrimary: "350 58% 28%", themeBg: "40 55% 97%" },
  { value: "reception", label: "Reception", group: "Wedding", themePrimary: "40 50% 55%", themeBg: "40 55% 97%" },
  // Family rituals
  { value: "baby_shower", label: "Baby Shower", group: "Family", themePrimary: "200 50% 62%", themeBg: "200 60% 97%" },
  { value: "godh_bharai", label: "Godh Bharai", group: "Family", themePrimary: "200 50% 62%", themeBg: "200 60% 97%" },
  { value: "seemantham", label: "Seemantham / Valaikappu", group: "Family", themePrimary: "22 75% 63%", themeBg: "22 80% 97%" },
  { value: "naming", label: "Naming Ceremony (Naamkaran)", group: "Family", themePrimary: "22 75% 63%", themeBg: "22 80% 97%" },
  { value: "annaprashan", label: "Annaprashan / First Rice", group: "Family", themePrimary: "22 75% 63%", themeBg: "22 80% 97%" },
  { value: "mundan", label: "Mundan / Tonsuring", group: "Family", themePrimary: "22 75% 63%", themeBg: "22 80% 97%" },
  { value: "thread_ceremony", label: "Thread Ceremony (Upanayanam)", group: "Family", themePrimary: "22 75% 63%", themeBg: "22 80% 97%" },
  // Milestones
  { value: "house_warming", label: "Housewarming (Griha Pravesh)", group: "Milestones", themePrimary: "135 30% 52%", themeBg: "135 35% 97%" },
  { value: "new_car", label: "New Car Pooja", group: "Milestones", themePrimary: "230 45% 55%", themeBg: "230 50% 97%" },
  { value: "new_job", label: "New Job / Promotion", group: "Milestones", themePrimary: "230 45% 55%", themeBg: "230 50% 97%" },
  { value: "graduation", label: "Graduation", group: "Milestones", themePrimary: "230 45% 55%", themeBg: "230 50% 97%" },
  { value: "retirement", label: "Retirement / Farewell", group: "Milestones", themePrimary: "175 45% 42%", themeBg: "175 50% 97%" },
  // Hindu festivals
  { value: "diwali", label: "Diwali", group: "Hindu Festivals", themePrimary: "25 80% 52%", themeBg: "25 80% 97%" },
  { value: "holi", label: "Holi", group: "Hindu Festivals", themePrimary: "320 70% 55%", themeBg: "320 60% 97%" },
  { value: "raksha_bandhan", label: "Raksha Bandhan", group: "Hindu Festivals", themePrimary: "350 58% 28%", themeBg: "40 55% 97%" },
  { value: "karwa_chauth", label: "Karwa Chauth", group: "Hindu Festivals", themePrimary: "350 58% 28%", themeBg: "350 30% 97%" },
  { value: "navratri", label: "Navratri & Durga Puja", group: "Hindu Festivals", themePrimary: "350 58% 28%", themeBg: "40 55% 97%" },
  { value: "ganesh_chaturthi", label: "Ganesh Chaturthi", group: "Hindu Festivals", themePrimary: "25 80% 52%", themeBg: "25 80% 97%" },
  { value: "janmashtami", label: "Janmashtami", group: "Hindu Festivals", themePrimary: "230 45% 55%", themeBg: "230 50% 97%" },
  { value: "bhai_dooj", label: "Bhai Dooj", group: "Hindu Festivals", themePrimary: "350 58% 28%", themeBg: "40 55% 97%" },
  { value: "dhanteras", label: "Dhanteras", group: "Hindu Festivals", themePrimary: "40 80% 50%", themeBg: "40 60% 97%" },
  { value: "makar_sankranti", label: "Makar Sankranti / Pongal", group: "Hindu Festivals", themePrimary: "25 80% 52%", themeBg: "25 80% 97%" },
  { value: "onam", label: "Onam", group: "Hindu Festivals", themePrimary: "100 35% 40%", themeBg: "100 35% 97%" },
  { value: "ugadi", label: "Ugadi / Gudi Padwa", group: "Hindu Festivals", themePrimary: "25 80% 52%", themeBg: "25 80% 97%" },
  { value: "vishu", label: "Vishu", group: "Hindu Festivals", themePrimary: "40 80% 50%", themeBg: "40 60% 97%" },
  { value: "baisakhi", label: "Baisakhi", group: "Hindu Festivals", themePrimary: "40 80% 50%", themeBg: "40 60% 97%" },
  { value: "chhath", label: "Chhath Puja", group: "Hindu Festivals", themePrimary: "25 80% 52%", themeBg: "25 80% 97%" },
  // Other faith festivals
  { value: "eid", label: "Eid-ul-Fitr / Eid-ul-Adha", group: "Other Festivals", themePrimary: "165 40% 42%", themeBg: "165 40% 97%" },
  { value: "ramzan", label: "Ramzan / Iftar", group: "Other Festivals", themePrimary: "165 40% 42%", themeBg: "165 40% 97%" },
  { value: "christmas", label: "Christmas", group: "Other Festivals", themePrimary: "354 65% 50%", themeBg: "354 50% 97%" },
  { value: "easter", label: "Easter", group: "Other Festivals", themePrimary: "320 50% 55%", themeBg: "320 50% 97%" },
  { value: "guru_nanak_jayanti", label: "Guru Nanak Jayanti", group: "Other Festivals", themePrimary: "40 50% 50%", themeBg: "40 55% 97%" },
  { value: "lohri", label: "Lohri", group: "Other Festivals", themePrimary: "25 80% 52%", themeBg: "25 80% 97%" },
  { value: "parsi_navjote", label: "Parsi Navjote / Navroze", group: "Other Festivals", themePrimary: "320 50% 55%", themeBg: "320 50% 97%" },
  // Special days
  { value: "valentines", label: "Valentine's Day", group: "Special Days", themePrimary: "340 70% 58%", themeBg: "340 70% 97%" },
  { value: "mothers_day", label: "Mother's Day", group: "Special Days", themePrimary: "340 70% 58%", themeBg: "340 70% 97%" },
  { value: "fathers_day", label: "Father's Day", group: "Special Days", themePrimary: "230 45% 55%", themeBg: "230 50% 97%" },
  { value: "teachers_day", label: "Teacher's Day", group: "Special Days", themePrimary: "230 45% 55%", themeBg: "230 50% 97%" },
  { value: "friendship_day", label: "Friendship Day", group: "Special Days", themePrimary: "262 45% 55%", themeBg: "262 60% 97%" },
  // Travel & catch-all
  { value: "trip", label: "Trip / Travel", group: "Experiences", themePrimary: "175 45% 42%", themeBg: "175 50% 97%" },
  { value: "other", label: "Other", group: "Custom", themePrimary: "262 45% 55%", themeBg: "262 60% 97%" },
];

(async () => {
  const c = await mysql.createConnection({
    host: process.env.DB_HOST || "localhost",
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER,
    password: process.env.DB_PASS,
    database: process.env.DB_NAME,
  });
  try {
    const [[{ cnt }]] = await c.query("SELECT COUNT(*) AS cnt FROM occasions");
    if (cnt > 0) {
      console.log(`[seed-occasions] ${cnt} occasions already present — skipping (preserving admin edits)`);
      return;
    }
    for (let i = 0; i < OCCASIONS.length; i++) {
      const o = OCCASIONS[i];
      await c.query(
        `INSERT INTO occasions (id, value, label, group_name, theme_primary, theme_bg, position, is_active)
         VALUES (?, ?, ?, ?, ?, ?, ?, 1)
         ON DUPLICATE KEY UPDATE
           label = VALUES(label), group_name = VALUES(group_name),
           theme_primary = VALUES(theme_primary), theme_bg = VALUES(theme_bg),
           position = VALUES(position), is_active = 1`,
        [randomUUID(), o.value, o.label, o.group, o.themePrimary, o.themeBg, i]
      );
    }
    console.log(`[seed-occasions] seeded ${OCCASIONS.length} default occasions`);
  } finally {
    await c.end();
  }
})().catch((e) => { console.error("[seed-occasions] FAILED:", e.message); process.exit(1); });
