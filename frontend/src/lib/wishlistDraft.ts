// A wishlist the user filled in *before* signing up. We stash it in localStorage
// so that after they authenticate (instantly via Google, or after email
// verification + sign-in) the wishlist can be created automatically from their
// saved draft — no re-entering the form.

const KEY = "pickabuuu_wishlist_draft";

export interface WishlistDraft {
  event_type: string;
  event_type_custom?: string;
  event_name?: string;
  event_date: string;
  closing_date: string;
  wishmaker_message?: string;
  upi_id?: string;
  upi_qr_url?: string;
  host_phone?: string;
  privacy_mode?: "password" | "link_only" | "public";
  passcode?: string;
  display_name?: string;
  city_id?: string;
  bio?: string;
  cover_image_url?: string;
  consent_version?: string;
  shipping_address?: string;
}

export function saveDraft(draft: WishlistDraft): void {
  try { localStorage.setItem(KEY, JSON.stringify(draft)); } catch { /* storage full / disabled */ }
}

export function loadDraft(): WishlistDraft | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const d = JSON.parse(raw);
    // Minimal shape check — a draft is only useful with the required fields.
    if (d && typeof d.event_type === "string" && d.event_date && d.closing_date) return d as WishlistDraft;
    return null;
  } catch { return null; }
}

export function clearDraft(): void {
  try { localStorage.removeItem(KEY); } catch { /* ignore */ }
}

export function hasDraft(): boolean {
  return loadDraft() !== null;
}
