import "./index.css";

import React, { Suspense } from "react";
import { createRoot } from "react-dom/client";
import { getAnalytics, logEvent } from "firebase/analytics";

import App from "./components/App";
import { firebaseApp } from "./firebase";

// import i18n (needs to be bundled ;))
import "./i18n";

try {
  const analytics = getAnalytics(firebaseApp);
  logEvent(analytics, "screen_view", {
    firebase_screen: "index",
    firebase_screen_class: "index",
    app_name: "Longwave",
    screen_name: "index",
  });
} catch {
  // Analytics is unavailable (for example if blocked or unsupported).
}

createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <Suspense fallback={<div>Loading...</div>}>
      <App />
    </Suspense>
  </React.StrictMode>
);
