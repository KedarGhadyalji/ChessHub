// ============================================================
// useAuth.js
// Convenience hook for auth state and actions.
// ============================================================

import { useEffect } from "react";
import useAuthStore from "@store/authStore";

const useAuth = () => {
  const {
    admin,
    token,
    isLoading,
    error,
    isInitialised,
    login,
    logout,
    checkAuth,
    clearError,
  } = useAuthStore();

  // Verify token on first mount
  useEffect(() => {
    if (!isInitialised) checkAuth();
  }, []);

  return {
    admin,
    token,
    isLoading,
    error,
    isInitialised,
    isAuthenticated: !!token && !!admin,
    login,
    logout,
    clearError,
  };
};

export default useAuth;
