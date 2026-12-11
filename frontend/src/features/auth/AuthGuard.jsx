// ============================================================
// AuthGuard.jsx
// Wraps any subtree that requires authentication.
// Shows a full-screen spinner while the initial token check
// is in flight, then either renders children or redirects to
// /admin/login (preserving the intended destination).
//
// Also periodically refreshes the session while mounted — same
// behavior as ProtectedRoute, see that file for why.
//
// Usage:
//   <AuthGuard>
//     <SomeProtectedComponent />
//   </AuthGuard>
//
// Note: ProtectedRoute in routes/ProtectedRoute.jsx already
// handles this at the route level. AuthGuard is the reusable
// component equivalent for use inside feature code.
// ============================================================

import { useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import useAuthStore from "@store/authStore";
import PageLoader from "@components/ui/PageLoader";

const REFRESH_INTERVAL_MS = 6 * 60 * 60 * 1000; // 6 hours

export default function AuthGuard({ children, redirectTo = "/admin/login" }) {
  const { token, admin, isInitialised, checkAuth, refresh } = useAuthStore();
  const navigate = useNavigate();
  const location = useLocation();

  // Run the token check on first mount if not yet done
  useEffect(() => {
    if (!isInitialised) checkAuth();
  }, [isInitialised, checkAuth]);

  // Periodically extend the session while this subtree stays mounted
  useEffect(() => {
    if (!isInitialised || !token || !admin) return;
    const id = setInterval(() => refresh(), REFRESH_INTERVAL_MS);
    return () => clearInterval(id);
  }, [isInitialised, token, admin, refresh]);

  // Once initialised, redirect if not authenticated
  useEffect(() => {
    if (isInitialised && (!token || !admin)) {
      navigate(redirectTo, {
        replace: true,
        state: { from: location },
      });
    }
  }, [isInitialised, token, admin, navigate, redirectTo, location]);

  // Still checking token — show spinner
  if (!isInitialised) {
    return <PageLoader />;
  }

  // Not authenticated — render nothing (redirect effect fires above)
  if (!token || !admin) {
    return null;
  }

  // Authenticated — render the protected subtree
  return children;
}
