const WATI_URL = process.env.WATI_API_URL;
const WATI_TOKEN = process.env.WATI_API_TOKEN;

function normalize(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (digits.startsWith("91") && digits.length >= 12) return digits;
  if (digits.startsWith("0")) return "91" + digits.slice(1);
  if (digits.length === 10) return "91" + digits;
  return digits;
}

export async function sendWhatsApp(phone: string, message: string): Promise<void> {
  if (!WATI_URL || !WATI_TOKEN) return;
  const number = normalize(phone);
  try {
    await fetch(`${WATI_URL}/api/v1/sendSessionMessage/${number}`, {
      method: "POST",
      headers: { Authorization: `Bearer ${WATI_TOKEN}`, "Content-Type": "application/json" },
      body: JSON.stringify({ messageText: message }),
    });
  } catch (err) {
    console.error("WhatsApp send failed:", err);
  }
}
