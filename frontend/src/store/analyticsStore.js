// ============================================================
// analyticsStore.js
// Admin analytics state.
// Caches chart data to avoid re-fetching on tab switch.
// ============================================================

import { create } from "zustand";
import { devtools } from "zustand/middleware";
import {
  getOverview,
  getVisitorTrend,
  getPopularLessons,
  getPopularSearches,
  getZeroResults,
} from "@services/analyticsService";

const useAnalyticsStore = create(
  devtools(
    (set, get) => ({
      // ── State ──────────────────────────────────────────────
      overview: null,
      visitorTrend: [],
      popularLessons: [],
      popularSearches: [],
      zeroResults: [],

      isLoading: false,
      overviewLoading: false,
      error: null,

      // Selected time range (days) for trend charts
      trendDays: 30,

      // ── Actions ────────────────────────────────────────────

      fetchOverview: async () => {
        set({ overviewLoading: true });
        try {
          const res = await getOverview();
          set({ overview: res.data, overviewLoading: false });
        } catch (err) {
          set({ overviewLoading: false, error: err.message });
        }
      },

      fetchAll: async (days) => {
        const d = days ?? get().trendDays;
        set({ isLoading: true, error: null, trendDays: d });
        try {
          const [overviewRes, visitorRes, lessonsRes, searchRes, zeroRes] =
            await Promise.all([
              getOverview(),
              getVisitorTrend(d),
              getPopularLessons(10, d),
              getPopularSearches(10, d),
              getZeroResults(10),
            ]);
          set({
            overview: overviewRes.data ?? null,
            visitorTrend: visitorRes.data ?? [],
            popularLessons: lessonsRes.data ?? [],
            popularSearches: searchRes.data ?? [],
            zeroResults: zeroRes.data ?? [],
            isLoading: false,
          });
        } catch (err) {
          set({
            isLoading: false,
            error: err.message ?? "Failed to load analytics.",
          });
        }
      },

      setTrendDays: (days) => {
        set({ trendDays: days });
        get().fetchAll(days);
      },

      clearError: () => set({ error: null }),
    }),
    { name: "analyticsStore" },
  ),
);

export const useOverview = () => useAnalyticsStore((s) => s.overview);
export const useVisitorTrend = () => useAnalyticsStore((s) => s.visitorTrend);
export const usePopularLessons = () =>
  useAnalyticsStore((s) => s.popularLessons);

export default useAnalyticsStore;
