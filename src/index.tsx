import "./index.css";

import React, { Suspense } from "react";
import { createRoot } from "react-dom/client";

import App from "./components/App";

// import i18n (needs to be bundled ;))
import "./i18n";

createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <Suspense fallback={<div>Loading...</div>}>
      <App />
    </Suspense>
  </React.StrictMode>
);
