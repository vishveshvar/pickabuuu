import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";

import { initWebVitals } from "./lib/vitals";

initWebVitals();

createRoot(document.getElementById("root")!).render(<App />);

// Global fix: Prevent scrolling on number inputs from changing their value
document.addEventListener('wheel', (e) => {
  if (document.activeElement && (document.activeElement as HTMLInputElement).type === 'number') {
    (document.activeElement as HTMLElement).blur();
  }
}, { passive: false });
