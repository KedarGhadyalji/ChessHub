// ============================================================
// suggestionStore.js
// Admin suggestion management state.
// ============================================================

import { create } from "zustand";
import { devtools } from "zustand/middleware";
import {
  adminGetSuggestions,
  adminUpdateSuggestion,
  adminDeleteSuggestion,
} from "@services/suggestionService";

const useSuggestionStore = create(
  devtools(
    (set, get) => ({
      // ── State ──────────────────────────────────────────────
      suggestions: [],
      total: 0,
      meta: null,
      isLoading: false,
      error: null,
      statusFilter: "OPEN", // 'OPEN' | 'IN_REVIEW' | 'RESOLVED' | 'DISMISSED' | ''

      // ── Actions ────────────────────────────────────────────

      fetchSuggestions: async (params = {}) => {
        set({ isLoading: true, error: null });
        const query = {
          status: get().statusFilter,
          ...params,
        };
        // Strip empty status (means "all")
        if (!query.status) delete query.status;

        try {
          const res = await adminGetSuggestions(query);
          set({
            suggestions: res.data ?? [],
            total: res.meta?.total ?? 0,
            meta: res.meta ?? null,
            isLoading: false,
          });
        } catch (err) {
          set({
            isLoading: false,
            error: err.message ?? "Failed to load suggestions.",
          });
        }
      },

      setStatusFilter: (status) => {
        set({ statusFilter: status });
        // Auto-refresh with new filter
        get().fetchSuggestions();
      },

      updateStatus: async (id, status, adminNotes = "") => {
        const prev = get().suggestions;
        // Optimistic update
        set((s) => ({
          suggestions: s.suggestions.map((sg) =>
            sg.id === id ? { ...sg, status, adminNotes } : sg,
          ),
        }));
        try {
          const res = await adminUpdateSuggestion(id, { status, adminNotes });
          set((s) => ({
            suggestions: s.suggestions.map((sg) =>
              sg.id === id ? res.data : sg,
            ),
          }));
          return { success: true };
        } catch (err) {
          set({ suggestions: prev, error: err.message });
          return { success: false, error: err.message };
        }
      },

      deleteSuggestion: async (id) => {
        const prev = get().suggestions;
        set((s) => ({
          suggestions: s.suggestions.filter((sg) => sg.id !== id),
          total: s.total - 1,
        }));
        try {
          await adminDeleteSuggestion(id);
          return { success: true };
        } catch (err) {
          set({ suggestions: prev, total: prev.length });
          return { success: false, error: err.message };
        }
      },

      clearError: () => set({ error: null }),
    }),
    { name: "suggestionStore" },
  ),
);

export default useSuggestionStore;
