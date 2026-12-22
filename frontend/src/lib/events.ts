const CHANNEL_NAME = "pickabuuu_sync";

/**
 * Broadcasts a wishlist update event to all active browser tabs and within the current window.
 */
export function broadcastWishlistUpdate() {
  try {
    if (typeof window !== "undefined") {
      if ("BroadcastChannel" in window) {
        const bc = new BroadcastChannel(CHANNEL_NAME);
        bc.postMessage({ type: "WISHLIST_UPDATED", timestamp: Date.now() });
        bc.close();
      }
      localStorage.setItem("pickabuuu_wishlist_updated", Date.now().toString());
      window.dispatchEvent(new CustomEvent("wishlist-updated"));
    }
  } catch (e) {
    console.error("Failed to broadcast wishlist update:", e);
  }
}

/**
 * Subscribes to cross-tab and in-window wishlist update events.
 * Returns an unsubscribe cleanup function.
 */
export function subscribeWishlistUpdate(callback: () => void): () => void {
  if (typeof window === "undefined") return () => {};

  let bc: BroadcastChannel | null = null;
  if ("BroadcastChannel" in window) {
    try {
      bc = new BroadcastChannel(CHANNEL_NAME);
      bc.onmessage = (event) => {
        if (event.data?.type === "WISHLIST_UPDATED") {
          callback();
        }
      };
    } catch {
      bc = null;
    }
  }

  const handleStorage = (e: StorageEvent) => {
    if (e.key === "pickabuuu_wishlist_updated") {
      callback();
    }
  };

  const handleCustom = () => {
    callback();
  };

  window.addEventListener("storage", handleStorage);
  window.addEventListener("wishlist-updated", handleCustom);

  return () => {
    if (bc) {
      bc.close();
    }
    window.removeEventListener("storage", handleStorage);
    window.removeEventListener("wishlist-updated", handleCustom);
  };
}
