// ============================================================
// ProtectedRoute.jsx
// Wraps admin routes. Three states:
//   1. isInitialised=false → show full-screen spinner (checking JWT)
//   2. isAuthenticated=false → redirect to /admin/login
//   3. isAuthenticated=true  → render children
//
// Also keeps the session alive for long-open tabs: while
// authenticated, it silently refreshes the JWT every few hours
// (see REFRESH_INTERVAL_MS) so an admin who leaves the panel open
// all day doesn't hit the token's expiry mid-session, on top of
// the refresh that already happens once on mount via checkAuth().
// ============================================================

import { Navigate, Outlet, useLocation } from "react-router-dom";
import useAuthStore from "@store/authStore";
import { useEffect } from "react";

const REFRESH_INTERVAL_MS = 6 * 60 * 60 * 1000; // 6 hours

export default function ProtectedRoute() {
  const { token, admin, isInitialised, checkAuth, refresh } = useAuthStore();

  // Trigger auth check if not yet done
  useEffect(() => {
    if (!isInitialised) checkAuth();
  }, [isInitialised]);

  // Periodically extend the session while this stays mounted
  // (i.e. while the admin is anywhere in the admin section).
  useEffect(() => {
    if (!isInitialised || !token || !admin) return;
    const id = setInterval(() => refresh(), REFRESH_INTERVAL_MS);
    return () => clearInterval(id);
  }, [isInitialised, token, admin, refresh]);

  // Still verifying token — show centered spinner
  if (!isInitialised) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-4">
          <div className="w-10 h-10 border-4 border-primary/30 border-t-primary rounded-full animate-spin" />
          <p className="text-sm text-muted-foreground">Verifying session…</p>
        </div>
      </div>
    );
  }

  // Not authenticated — redirect to login, remember where they were
  const location = useLocation();
  if (!token || !admin) {
    return <Navigate to="/admin/login" state={{ from: location }} replace />;
  }

  // Authenticated — render nested admin routes
  return <Outlet />;
}
