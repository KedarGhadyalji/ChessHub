// ============================================================
// useAuthRedirect.js
// Hook used on the LoginPage to redirect already-authenticated
// admins away from the login screen immediately.
//
// Also exposes the `from` location so after a successful login
// the user lands back where they were trying to go.
//
// Usage in LoginPage:
//   const { from } = useAuthRedirect();
//   // After login success:
//   navigate(from, { replace: true });
// ============================================================

import { useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import useAuthStore from "@store/authStore";

/**
 * @param {string} [destination='/admin/dashboard']
 *   Where to send already-authenticated admins.
 * @returns {{ from: string }}
 *   `from` is the path the user was trying to reach before
 *   being redirected to login, or the default dashboard path.
 */
export default function useAuthRedirect(destination = "/admin/dashboard") {
  const { token, admin } = useAuthStore();
  const navigate = useNavigate();
  const location = useLocation();

  // Where the user originally wanted to go (set by ProtectedRoute)
  const from = location.state?.from?.pathname ?? destination;

  // If already authenticated, skip the login page entirely
  useEffect(() => {
    if (token && admin) {
      navigate(from, { replace: true });
    }
  }, [token, admin, navigate, from]);

  return { from };
}
