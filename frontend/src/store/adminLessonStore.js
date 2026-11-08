// ============================================================
// adminLessonStore.js
// Admin lesson management state (list, delete, toggle publish).
// Fix: strip empty-string published filter before API call so
// "All status" truly returns all lessons (published + draft).
// ============================================================

import { create } from "zustand";
import { devtools } from "zustand/middleware";
import {
  adminGetLessons,
  adminDeleteLesson,
  adminUpdateLesson,
  adminDuplicateLesson,
  adminCreatePreviewLink,
  adminRevokePreviewLink,
  getLessonStats,
} from "@services/lessonService";

/**
 * Build clean params for the API — omit empty-string values
 * so they don't accidentally filter the query.
 */
const buildParams = (filters) => {
  const params = {};
  if (filters.section) params.section = filters.section;
  if (filters.published) params.published = filters.published; // only send 'true'/'false', never ''
  if (filters.page) params.page = filters.page;
  if (filters.limit) params.limit = filters.limit;
  if (filters.q) params.q = filters.q;
  return params;
};

const useAdminLessonStore = create(
  devtools(
    (set, get) => ({
      // ── State ──────────────────────────────────────────────
      lessons: [],
      total: 0,
      meta: null,
      stats: null,
      isLoading: false,
      error: null,

      // Active filter state — empty string means "all" (no filter)
      filters: { section: "", published: "", page: 1, limit: 15, q: "" },

      // ── Actions ────────────────────────────────────────────

      fetchLessons: async (params = {}) => {
        const merged = { ...get().filters, ...params };
        set({ isLoading: true, error: null, filters: merged });
        try {
          // Strip empty strings before sending to API
          const cleanParams = buildParams(merged);
          const res = await adminGetLessons(cleanParams);
          set({
            lessons: res.data ?? [],
            total: res.meta?.total ?? 0,
            meta: res.meta ?? null,
            isLoading: false,
          });
        } catch (err) {
          set({
            isLoading: false,
            error: err.message ?? "Failed to load lessons.",
          });
        }
      },

      fetchStats: async () => {
        try {
          const res = await getLessonStats();
          set({ stats: res.data });
        } catch {
          /* stats are non-critical */
        }
      },

      /**
       * Toggle published status optimistically.
       */
      togglePublished: async (id) => {
        const prev = get().lessons;
        const lesson = prev.find((l) => l.id === id);
        if (!lesson) return { success: false };

        // Optimistic flip
        set((s) => ({
          lessons: s.lessons.map((l) =>
            l.id === id ? { ...l, published: !l.published } : l,
          ),
        }));

        try {
          await adminUpdateLesson(id, { published: !lesson.published });
          return { success: true };
        } catch (err) {
          set({ lessons: prev });
          return { success: false, error: err.message };
        }
      },

      deleteLesson: async (id) => {
        const prev = get().lessons;
        set((s) => ({
          lessons: s.lessons.filter((l) => l.id !== id),
          total: Math.max(0, s.total - 1),
        }));
        try {
          await adminDeleteLesson(id);
          return { success: true };
        } catch (err) {
          set({ lessons: prev, total: prev.length });
          return { success: false, error: err.message };
        }
      },

      setFilters: (filters) =>
        set((s) => ({ filters: { ...s.filters, ...filters, page: 1 } })),

      setPage: (page) => set((s) => ({ filters: { ...s.filters, page } })),

      /**
       * Clone a lesson (and its blocks) as a new unpublished draft,
       * and add it straight to the top of the current list so it's
       * visible immediately without a full refetch.
       */
      duplicateLesson: async (id) => {
        try {
          const res = await adminDuplicateLesson(id);
          set((s) => ({
            lessons: [res.data, ...s.lessons],
            total: s.total + 1,
          }));
          return { success: true, lesson: res.data };
        } catch (err) {
          return {
            success: false,
            error: err.message ?? "Failed to duplicate lesson.",
          };
        }
      },

      /**
       * Generate (or replace) a shareable draft-preview link for a
       * lesson. Doesn't touch the list — just hands back the token
       * for the caller to build a URL and show/copy.
       */
      createPreviewLink: async (id) => {
        try {
          const res = await adminCreatePreviewLink(id);
          return { success: true, previewToken: res.data.previewToken };
        } catch (err) {
          return {
            success: false,
            error: err.message ?? "Failed to create preview link.",
          };
        }
      },

      /** Revoke a lesson's draft-preview link, if one exists. */
      revokePreviewLink: async (id) => {
        try {
          await adminRevokePreviewLink(id);
          return { success: true };
        } catch (err) {
          return {
            success: false,
            error: err.message ?? "Failed to revoke preview link.",
          };
        }
      },

      clearError: () => set({ error: null }),
    }),
    { name: "adminLessonStore" },
  ),
);

export default useAdminLessonStore;
