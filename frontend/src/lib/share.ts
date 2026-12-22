import { toast } from "sonner";

interface ShareOpts {
  url: string;
  title?: string;
  text?: string;
  /** What to copy to the clipboard on fallback. Defaults to `url`. */
  copyText?: string;
  /** Success toast shown after a clipboard-copy fallback. Defaults to "Link copied!". */
  copiedToast?: string;
}

// Share via the native sheet when available. A genuine user cancel (AbortError)
// does nothing; ANY other failure — or no native share at all (common on desktop
// browsers) — falls back to copying the link with a toast, so the button is never
// silent.
export async function shareOrCopy({ url, title, text, copyText, copiedToast }: ShareOpts): Promise<void> {
  const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);

  if (isMobile && typeof navigator.share === "function") {
    try {
      // Avoid URL duplication in WhatsApp/iOS/Android share sheets
      let cleanText = text;
      if (cleanText && url && cleanText.includes(url)) {
        cleanText = cleanText.replace(url, "").trim();
      }
      await navigator.share({ title, text: cleanText || undefined, url });
      return;
    } catch (e: any) {
      if (e?.name === "AbortError") return; // user dismissed the share sheet — stop
      // otherwise the share genuinely failed → fall through to custom modal
    }
  }
  // Fallback to custom desktop share modal
  window.dispatchEvent(
    new CustomEvent("open-share-modal", {
      detail: { url, title, text, copyText, copiedToast },
    })
  );
}
