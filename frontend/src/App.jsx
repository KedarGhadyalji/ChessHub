// ============================================================
// App.jsx — Root application component
// Provides: BrowserRouter, global overlays, keyboard shortcuts
// ============================================================

import { useEffect } from "react";
import { BrowserRouter } from "react-router-dom";
import AppRoutes from "@routes/index";
import ToastLayer from "@components/ui/ToastLayer";
import GlobalSearchOverlay from "@features/search/GlobalSearchOverlay";
import useUiStore from "@store/uiStore";
import api from "@services/api";

// Fires exactly once per browser tab, guarded by sessionStorage —
// which survives page refreshes (only cleared when the tab closes)
// — so refreshing the page never counts as a second visit. This
// replaced a backend middleware that used to fire on every single
// API call instead of once per visit; see visitorTracker.js on the
// backend for the full story.
//
// Also skips entirely while in the admin section — the site owner
// using their own dashboard shouldn't count as site traffic, and
// previously it did (that's what made the analytics page's own
// numbers change every time it was viewed or refreshed).
function trackVisitOnce() {
  if (window.location.pathname.startsWith("/admin")) return;

  const KEY = "chk_visit_tracked";
  if (sessionStorage.getItem(KEY)) return;
  sessionStorage.setItem(KEY, "1");
  api.post("/track-visit").catch(() => {
    // Tracking must never be allowed to break the app. If it fails,
    // clear the flag so a later navigation in this tab can retry.
    sessionStorage.removeItem(KEY);
  });
}

export default function App() {
  const { applyTheme, openSearch } = useUiStore();

  useEffect(() => {
    applyTheme();
  }, []);

  useEffect(() => {
    trackVisitOnce();
  }, []);

  return (
    <BrowserRouter>
      <AppRoutes />
      <ToastLayer />
      <GlobalSearchOverlay />
    </BrowserRouter>
  );
}
