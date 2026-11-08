// ============================================================
// main.jsx
// React application entry point.
// Applies persisted theme before first paint to avoid flash.
// ============================================================

import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import "./index.css";

// Apply persisted theme immediately before React renders
// to avoid a flash of the wrong color scheme.
try {
  const stored = JSON.parse(localStorage.getItem("chk-ui") || "{}");
  const theme = stored?.state?.theme ?? "dark";
  document.documentElement.classList.toggle("dark", theme === "dark");
} catch {
  document.documentElement.classList.add("dark");
}

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
