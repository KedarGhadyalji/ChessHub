// ============================================================
// lessonStore.js  — Complete implementation
// Public lesson viewer state.
//
// Responsibilities:
//   • Fetch + cache a single lesson by slug
//   • Track per-block animation step indexes
//   • Record view events (fire-and-forget)
//   • Provide section + lesson list state for LessonsPage
// ============================================================

import { create } from "zustand";
import { devtools } from "zustand/middleware";
import { useShallow } from "zustand/react/shallow";
import {
  getLessonBySlug,
  getLessons,
  getFeaturedLessons,
  getRecentLessons,
  recordView,
} from "@services/lessonService";
import { getSections } from "@services/sectionService";

const useLessonStore = create(
  devtools(
    (set, get) => ({
      // ── Current lesson (viewer) ────────────────────────────
      lesson: null,
      blocks: [],
      isLoading: false,
      error: null,

      // ── Animation: { [blockId]: currentStepIndex } ─────────
      animationSteps: {},

      // ── Lesson library (LessonsPage) ───────────────────────
      lessons: [],
      lessonsTotal: 0,
      lessonsMeta: null, // { page, limit, totalPages }
      lessonsLoading: false,
      lessonsError: null,

      // ── Homepage data ──────────────────────────────────────
      featuredLessons: [],
      recentLessons: [],
      sections: [],
      homepageLoading: false,

      // ── Actions: viewer ────────────────────────────────────

      fetchLesson: async (slug, previewToken = null) => {
        // Don't re-fetch if same lesson already loaded
        if (get().lesson?.slug === slug && !get().error) return;

        set({ isLoading: true, error: null });
        try {
          const res = await getLessonBySlug(slug, previewToken);
          set({
            lesson: res.data,
            blocks: res.data.blocks ?? [],
            isLoading: false,
            animationSteps: {},
          });
          // View tracking — fire-and-forget, and guarded so a quick
          // remount of the viewer page (React StrictMode's dev-mode
          // double effect invocation, or simply revisiting the same
          // lesson again in this tab) doesn't record a second view.
          // This is a fast client-side first line of defense; the
          // backend also de-dupes by visitorId as the authoritative
          // guard (see lessonService.recordView).
          //
          // Skipped entirely for preview-link views — someone checking
          // an unpublished draft via a shared link shouldn't count as
          // real site traffic, same reasoning as excluding the admin's
          // own dashboard usage.
          const viewedKey = `chesshub:viewed:${slug}`;
          if (!previewToken && !sessionStorage.getItem(viewedKey)) {
            sessionStorage.setItem(viewedKey, "1");
            recordView(slug).catch(() => {});
          }
        } catch (err) {
          set({
            isLoading: false,
            error: err.message ?? "Failed to load lesson.",
          });
        }
      },

      clearLesson: () =>
        set({ lesson: null, blocks: [], error: null, animationSteps: {} }),

      // ── Actions: animation controls ────────────────────────

      nextStep: (blockId, maxSteps) =>
        set((s) => ({
          animationSteps: {
            ...s.animationSteps,
            [blockId]: Math.min(
              (s.animationSteps[blockId] ?? 0) + 1,
              maxSteps - 1,
            ),
          },
        })),

      prevStep: (blockId) =>
        set((s) => ({
          animationSteps: {
            ...s.animationSteps,
            [blockId]: Math.max((s.animationSteps[blockId] ?? 0) - 1, 0),
          },
        })),

      restartStep: (blockId) =>
        set((s) => ({
          animationSteps: { ...s.animationSteps, [blockId]: 0 },
        })),

      getStep: (blockId) => get().animationSteps[blockId] ?? 0,

      // ── Actions: lesson library ────────────────────────────

      fetchLessons: async (params = {}) => {
        set({ lessonsLoading: true, lessonsError: null });
        try {
          const res = await getLessons(params);
          set({
            lessons: res.data,
            lessonsTotal: res.meta?.total ?? 0,
            lessonsMeta: res.meta ?? null,
            lessonsLoading: false,
          });
        } catch (err) {
          set({
            lessonsLoading: false,
            lessonsError: err.message ?? "Failed to load lessons.",
          });
        }
      },

      // ── Actions: homepage ──────────────────────────────────

      fetchHomepageData: async () => {
        if (get().homepageLoading) return;
        set({ homepageLoading: true });
        try {
          const [featuredRes, recentRes, sectionsRes] = await Promise.all([
            getFeaturedLessons(6),
            getRecentLessons(6),
            getSections(),
          ]);
          set({
            featuredLessons: featuredRes.data ?? [],
            recentLessons: recentRes.data ?? [],
            sections: sectionsRes.data ?? [],
            homepageLoading: false,
          });
        } catch {
          set({ homepageLoading: false });
        }
      },

      clearHomepageCache: () =>
        set({ featuredLessons: [], recentLessons: [], sections: [] }),
    }),
    { name: "lessonStore" },
  ),
);

// ── Granular selectors ─────────────────────────────────────
export const useCurrentLesson = () => useLessonStore((s) => s.lesson);
export const useLessonBlocks = () => useLessonStore((s) => s.blocks);
export const useLessonLoading = () => useLessonStore((s) => s.isLoading);
export const useLessonError = () => useLessonStore((s) => s.error);
export const useFeaturedLessons = () =>
  useLessonStore((s) => s.featuredLessons);
export const useRecentLessons = () => useLessonStore((s) => s.recentLessons);
export const useSections = () => useLessonStore((s) => s.sections);
// useShallow prevents the infinite-loop bug described in
// AnimationBlock.jsx: without it, this object-literal selector
// would return a new reference on every call, which breaks
// React's useSyncExternalStore snapshot check under zustand v5.
export const useLessonsPage = () =>
  useLessonStore(
    useShallow((s) => ({
      lessons: s.lessons,
      total: s.lessonsTotal,
      meta: s.lessonsMeta,
      loading: s.lessonsLoading,
      error: s.lessonsError,
    })),
  );

export default useLessonStore;
