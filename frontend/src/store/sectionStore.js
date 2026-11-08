// ============================================================
// sectionStore.js
// Admin section management state.
// Handles CRUD for sections with optimistic UI updates.
// ============================================================

import { create } from "zustand";
import { devtools } from "zustand/middleware";
import {
  getSections,
  adminCreateSection,
  adminUpdateSection,
  adminDeleteSection,
} from "@services/sectionService";

const useSectionStore = create(
  devtools(
    (set, get) => ({
      // ── State ──────────────────────────────────────────────
      sections: [],
      isLoading: false,
      isSaving: false,
      error: null,

      // ── Actions ────────────────────────────────────────────

      fetchSections: async () => {
        if (get().sections.length && !get().error) return; // use cache
        set({ isLoading: true, error: null });
        try {
          const res = await getSections();
          set({ sections: res.data ?? [], isLoading: false });
        } catch (err) {
          set({
            isLoading: false,
            error: err.message ?? "Failed to load sections.",
          });
        }
      },

      /** Force-refresh, ignoring cache. */
      refreshSections: async () => {
        set({ isLoading: true, error: null });
        try {
          const res = await getSections();
          set({ sections: res.data ?? [], isLoading: false });
        } catch (err) {
          set({
            isLoading: false,
            error: err.message ?? "Failed to load sections.",
          });
        }
      },

      createSection: async (data) => {
        set({ isSaving: true, error: null });
        try {
          const res = await adminCreateSection(data);
          set((s) => ({
            sections: [...s.sections, res.data],
            isSaving: false,
          }));
          return { success: true, section: res.data };
        } catch (err) {
          set({ isSaving: false, error: err.message });
          return { success: false, error: err.message };
        }
      },

      updateSection: async (id, data) => {
        set({ isSaving: true, error: null });
        // Optimistic update
        const prev = get().sections;
        set((s) => ({
          sections: s.sections.map((sec) =>
            sec.id === id ? { ...sec, ...data } : sec,
          ),
        }));
        try {
          const res = await adminUpdateSection(id, data);
          set((s) => ({
            sections: s.sections.map((sec) => (sec.id === id ? res.data : sec)),
            isSaving: false,
          }));
          return { success: true, section: res.data };
        } catch (err) {
          // Rollback on failure
          set({ sections: prev, isSaving: false, error: err.message });
          return { success: false, error: err.message };
        }
      },

      deleteSection: async (id) => {
        // Optimistic removal
        const prev = get().sections;
        set((s) => ({ sections: s.sections.filter((sec) => sec.id !== id) }));
        try {
          await adminDeleteSection(id);
          return { success: true };
        } catch (err) {
          // Rollback
          set({ sections: prev, error: err.message });
          return { success: false, error: err.message };
        }
      },

      clearError: () => set({ error: null }),
    }),
    { name: "sectionStore" },
  ),
);

export const useSections = () => useSectionStore((s) => s.sections);
export const useSectionLoading = () => useSectionStore((s) => s.isLoading);

export default useSectionStore;
