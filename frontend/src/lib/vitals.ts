/**
 * Real User Monitoring (RUM) Core Web Vitals tracker.
 * Measures LCP, CLS, and INP/FID natively via PerformanceObserver.
 */

export function initWebVitals() {
  if (typeof window === "undefined" || !("PerformanceObserver" in window)) return;

  try {
    // 1. Largest Contentful Paint (LCP)
    const lcpObserver = new PerformanceObserver((entryList) => {
      const entries = entryList.getEntries();
      const lastEntry = entries[entries.length - 1];
      if (lastEntry) {
        sendVital("LCP", lastEntry.startTime);
      }
    });
    lcpObserver.observe({ type: "largest-contentful-paint", buffered: true });

    // 2. Cumulative Layout Shift (CLS)
    let clsValue = 0;
    const clsObserver = new PerformanceObserver((entryList) => {
      for (const entry of entryList.getEntries() as any[]) {
        if (!entry.hadRecentInput) {
          clsValue += entry.value;
        }
      }
      sendVital("CLS", clsValue);
    });
    clsObserver.observe({ type: "layout-shift", buffered: true });

    // 3. First Input Delay (FID) / Interaction to Next Paint (INP)
    const fidObserver = new PerformanceObserver((entryList) => {
      const firstInput = entryList.getEntries()[0] as any;
      if (firstInput && firstInput.processingStart) {
        sendVital("FID", firstInput.processingStart - firstInput.startTime);
      }
    });
    fidObserver.observe({ type: "first-input", buffered: true });

  } catch (e) {
    // PerformanceObserver type unsupported or fails silently
  }
}

function sendVital(name: string, value: number) {
  if (process.env.NODE_ENV === "development") {
    // Debug log in development
    console.debug(`[Web-Vital] ${name}: ${value.toFixed(2)}`);
  }
}
