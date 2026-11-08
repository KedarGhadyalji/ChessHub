// ============================================================
// uiStore.js  — Complete implementation
// Global UI state: theme, toasts, modals, sidebar, search UI.
//
// Persistence: theme + sidebar state survive page reloads via
// Zustand's persist middleware (localStorage key: 'chk-ui').
// Toasts and modal are session-only (never persisted).
// ============================================================

import { create } from "zustand";
import { devtools, persist, subscribeWithSelector } from "zustand/middleware";

// ── Toast counter (module-level, never resets) ─────────────
let _toastId = 0;

// ── Toast defaults ─────────────────────────────────────────
const TOAST_DURATION = 4000; // ms — 0 = manual dismiss only

// ── Color schemes ────────────────────────────────────────────
// Independent from light/dark mode — each scheme defines its own
// full set of CSS variables for BOTH modes (see index.css), so any
// scheme can be viewed in light or dark. "default" applies no
// extra class, keeping the original app styling exactly as-is.
export const COLOR_SCHEMES = [
  { id: "default", label: "Default", className: null },
  { id: "clubhouse", label: "Clubhouse", className: "theme-clubhouse" },
  { id: "slate", label: "Study Slate", className: "theme-slate" },
  {
    id: "boardContrast",
    label: "Board Contrast",
    className: "theme-board-contrast",
  },
];

const SCHEME_CLASSNAMES = COLOR_SCHEMES.map((s) => s.className).filter(
  Boolean,
);

/** Swap the .theme-* class on <html> to match the given scheme id,
 * removing any other scheme class first (they're mutually exclusive). */
function applyColorSchemeClass(id) {
  const root = document.documentElement;
  root.classList.remove(...SCHEME_CLASSNAMES);
  const scheme = COLOR_SCHEMES.find((s) => s.id === id);
  if (scheme?.className) root.classList.add(scheme.className);
}

const useUiStore = create(
  devtools(
    persist(
      subscribeWithSelector((set, get) => ({
        // ════════════════════════════════════════════════════
        // THEME (light/dark mode)
        // ════════════════════════════════════════════════════
        theme: "dark", // 'dark' | 'light'

        toggleTheme: () => {
          const next = get().theme === "dark" ? "light" : "dark";
          document.documentElement.classList.toggle("dark", next === "dark");
          set({ theme: next });
        },

        setTheme: (theme) => {
          document.documentElement.classList.toggle("dark", theme === "dark");
          set({ theme });
        },

        /** Call on mount to sync DOM with persisted state. */
        applyTheme: () => {
          const { theme, colorScheme } = get();
          document.documentElement.classList.toggle("dark", theme === "dark");
          applyColorSchemeClass(colorScheme);
        },

        // ════════════════════════════════════════════════════
        // COLOR SCHEME (Default / Clubhouse / Study Slate / Board
        // Contrast) — orthogonal to light/dark above.
        // ════════════════════════════════════════════════════
        colorScheme: "default",

        setColorScheme: (id) => {
          applyColorSchemeClass(id);
          set({ colorScheme: id });
        },

        // ════════════════════════════════════════════════════
        // TOAST NOTIFICATIONS
        // ════════════════════════════════════════════════════
        toasts: [],

        /**
         * Push a new toast and auto-dismiss after `duration` ms.
         * Returns the toast ID so callers can dismiss manually.
         */
        toast: (
          title,
          message = "",
          type = "default",
          duration = TOAST_DURATION,
        ) => {
          const id = ++_toastId;
          set((s) => ({
            toasts: [
              ...s.toasts,
              { id, type, title, message, duration, createdAt: Date.now() },
            ],
          }));
          if (duration > 0) {
            setTimeout(() => get().dismissToast(id), duration);
          }
          return id;
        },

        // Convenience variants
        toastSuccess: (title, message, duration) =>
          get().toast(title, message, "success", duration),
        toastError: (title, message, duration) =>
          get().toast(title, message, "error", duration ?? 6000),
        toastInfo: (title, message, duration) =>
          get().toast(title, message, "info", duration),
        toastWarning: (title, message, duration) =>
          get().toast(title, message, "warning", duration),

        dismissToast: (id) =>
          set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),

        dismissAllToasts: () => set({ toasts: [] }),

        // ════════════════════════════════════════════════════
        // MODAL
        // ════════════════════════════════════════════════════
        // modal: null | { id: string, props: object }
        modal: null,

        openModal: (id, props = {}) => set({ modal: { id, props } }),
        closeModal: () => set({ modal: null }),
        isModalOpen: (id) => get().modal?.id === id,

        // ════════════════════════════════════════════════════
        // ADMIN SIDEBAR
        // ════════════════════════════════════════════════════
        sidebarCollapsed: false,

        toggleSidebar: () =>
          set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),
        collapseSidebar: () => set({ sidebarCollapsed: true }),
        expandSidebar: () => set({ sidebarCollapsed: false }),

        // ════════════════════════════════════════════════════
        // SEARCH UI
        // ════════════════════════════════════════════════════
        searchOpen: false, // global search overlay

        openSearch: () => set({ searchOpen: true }),
        closeSearch: () => set({ searchOpen: false }),
        toggleSearch: () => set((s) => ({ searchOpen: !s.searchOpen })),

        // ════════════════════════════════════════════════════
        // PAGE LOADING BAR  (thin top bar like NProgress)
        // ════════════════════════════════════════════════════
        pageLoading: false,
        startPageLoad: () => set({ pageLoading: true }),
        stopPageLoad: () => set({ pageLoading: false }),

        // ════════════════════════════════════════════════════
        // UNSAVED CHANGES GUARD
        // ════════════════════════════════════════════════════
        hasUnsavedChanges: false,
        setUnsavedChanges: (v) => set({ hasUnsavedChanges: v }),
      })),

      {
        name: "chk-ui",
        // Only persist theme, colorScheme, and sidebar state — never
        // toasts or modals
        partialize: (state) => ({
          theme: state.theme,
          colorScheme: state.colorScheme,
          sidebarCollapsed: state.sidebarCollapsed,
        }),
      },
    ),
    { name: "uiStore" },
  ),
);

// ── Granular selectors ─────────────────────────────────────
export const useTheme = () => useUiStore((s) => s.theme);
export const useColorScheme = () => useUiStore((s) => s.colorScheme);
export const useToasts = () => useUiStore((s) => s.toasts);
export const useModal = () => useUiStore((s) => s.modal);
export const useSidebarCollapsed = () => useUiStore((s) => s.sidebarCollapsed);
export const useSearchOpen = () => useUiStore((s) => s.searchOpen);
export const usePageLoading = () => useUiStore((s) => s.pageLoading);

export default useUiStore;
