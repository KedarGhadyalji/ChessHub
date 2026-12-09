// ============================================================
// analyticsService.js
// ============================================================
import api from "./api";

export const getOverview = () => api.get("/analytics/overview");
export const getVisitorTrend = (days = 30) =>
  api.get("/analytics/visitors", { params: { days } });
export const getPopularLessons = (limit, days) =>
  api.get("/analytics/lessons/popular", { params: { limit, days } });
export const getLessonViews = (id, days = 30) =>
  api.get(`/analytics/lessons/${id}/views`, { params: { days } });
export const getPopularSearches = (limit, days) =>
  api.get("/analytics/searches/popular", { params: { limit, days } });
export const getZeroResults = (limit) =>
  api.get("/analytics/searches/zero-results", { params: { limit } });
