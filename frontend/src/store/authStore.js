// ============================================================
// authStore.js  — Complete implementation
// Admin authentication state with JWT persistence.
//
// State shape:
//   admin         — decoded admin profile (id, email, name)
//   token         — raw JWT string
//   isLoading     — login request in-flight
//   error         — last login error message
//   isInitialised — true once checkAuth() has resolved
//
// Persistence: token stored in localStorage under 'chk_token'.
// Zustand itself does NOT persist this store (token is managed
// manually so we can clear it without clearing all persisted UI).
//
// Session lifetime: JWT_EXPIRES_IN on the backend controls the
// base session length (90 days by default). checkAuth() calls
// /auth/refresh (not a plain profile read) on every app load,
// re-signing the token with a fresh expiry each time — so an admin
// who opens the panel at least once within that window never has
// to log in again. ProtectedRoute also calls the standalone
// refresh() action periodically while a tab stays open, for the
// same reason.
// ============================================================

import { create } from "zustand";
import { devtools } from "zustand/middleware";
import api from "@services/api";

const TOKEN_KEY = "chk_token";

const useAuthStore = create(
  devtools(
    (set, get) => ({
      // ── State ─────────────────────────────────────────────
      admin: null,
      token: localStorage.getItem(TOKEN_KEY) || null,
      isLoading: false,
      error: null,
      isInitialised: false,

      // ── Computed helpers (call as functions) ───────────────
      isAuthenticated: () => !!(get().token && get().admin),

      // ── Actions ───────────────────────────────────────────

      /**
       * Login with email + password.
       * On success: stores token, sets admin profile.
       * On failure: sets error message, returns false.
       */
      login: async (email, password) => {
        set({ isLoading: true, error: null });
        try {
          const res = await api.post("/auth/login", { email, password });
          const { token, admin } = res.data;

          localStorage.setItem(TOKEN_KEY, token);
          set({
            token,
            admin,
            isLoading: false,
            error: null,
            isInitialised: true,
          });
          return { success: true };
        } catch (err) {
          const message = err.message || "Login failed. Please try again.";
          set({ isLoading: false, error: message });
          return { success: false, error: message };
        }
      },

      /**
       * Verify the stored JWT AND extend its expiry by calling
       * /auth/refresh instead of a plain /auth/me check. Called once
       * on app mount from ProtectedRoute. This is what makes "stay
       * logged in" actually work in practice: every time the admin
       * opens the panel, their session window resets to a fresh
       * JWT_EXPIRES_IN (90 days by default) — so as long as they
       * open it at least once within that window, they never see
       * the login screen. An abandoned token still genuinely expires
       * if the panel goes unused for the whole window.
       * Sets isInitialised=true regardless of outcome.
       */
      checkAuth: async () => {
        const token = get().token;
        if (!token) {
          set({ isInitialised: true });
          return;
        }
        try {
          const res = await api.post("/auth/refresh");
          const { token: freshToken, admin } = res.data;
          localStorage.setItem(TOKEN_KEY, freshToken);
          set({ token: freshToken, admin, isInitialised: true });
        } catch {
          // Token invalid or expired — clear everything
          localStorage.removeItem(TOKEN_KEY);
          set({ token: null, admin: null, isInitialised: true });
        }
      },

      /**
       * Silently extend the current session without affecting
       * isLoading/error UI state — meant to be called periodically
       * in the background (see ProtectedRoute's refresh interval)
       * while a tab stays open for a long time. Deliberately does
       * NOT clear the session on failure: a transient network error
       * shouldn't log the admin out. A genuinely expired/invalid
       * token still gets caught by the global 401 handler in
       * services/api.js, which is the sole place that forces logout.
       */
      refresh: async () => {
        const token = get().token;
        if (!token) return;
        try {
          const res = await api.post("/auth/refresh");
          const { token: freshToken, admin } = res.data;
          localStorage.setItem(TOKEN_KEY, freshToken);
          set({ token: freshToken, admin });
        } catch {
          /* transient failure — leave the existing session alone */
        }
      },

      /**
       * Log out: clear token, admin profile, and any error.
       */
      logout: () => {
        localStorage.removeItem(TOKEN_KEY);
        set({ token: null, admin: null, error: null });
      },

      /**
       * Update stored admin name (after profile edit).
       */
      updateAdminName: (name) =>
        set((s) => ({ admin: s.admin ? { ...s.admin, name } : null })),

      clearError: () => set({ error: null }),
    }),
    { name: "authStore" },
  ),
);

// ── Selector hooks (avoid re-renders on unrelated state changes) ──
export const useAdmin = () => useAuthStore((s) => s.admin);
export const useIsAuthenticated = () =>
  useAuthStore((s) => !!(s.token && s.admin));
export const useIsInitialised = () => useAuthStore((s) => s.isInitialised);
export const useAuthLoading = () => useAuthStore((s) => s.isLoading);
export const useAuthError = () => useAuthStore((s) => s.error);

export default useAuthStore;
