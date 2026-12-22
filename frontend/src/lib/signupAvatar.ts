// A profile photo the user picked during signup, before they were authenticated.
// The upload endpoint needs auth and email signups verify first, so we stash the
// compressed image as a data URL and upload it to their profile the moment they
// land authenticated (Google instantly, or email after verify + sign in).

import { api } from "@/lib/api";

const KEY = "pickabuuu_signup_avatar";

export function saveSignupAvatar(dataUrl: string): void {
  try { localStorage.setItem(KEY, dataUrl); } catch { /* storage full / disabled */ }
}

export function clearSignupAvatar(): void {
  try { localStorage.removeItem(KEY); } catch { /* ignore */ }
}

// Upload a stashed signup avatar (if any) to the now-authenticated user's profile.
// Safe to call after every sign-in: a no-op when there's nothing stashed, and it
// never throws — a failure just leaves the data for the next attempt.
export async function flushSignupAvatar(): Promise<boolean> {
  let dataUrl: string | null = null;
  try { dataUrl = localStorage.getItem(KEY); } catch { /* ignore */ }
  if (!dataUrl) return false;
  try {
    const blob = await (await fetch(dataUrl)).blob();
    const file = new File([blob], "avatar.jpg", { type: blob.type || "image/jpeg" });
    const { url } = await api.upload("/upload/image", file);
    await api.put("/profiles/me", { profile_photo_url: url });
    clearSignupAvatar();
    return true;
  } catch {
    return false; // keep it for next time
  }
}
