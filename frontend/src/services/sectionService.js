// ============================================================
// sectionService.js
// ============================================================
import api from "./api";

export const getSections = () => api.get("/sections");
export const getSectionBySlug = (slug) => api.get(`/sections/${slug}`);
export const adminCreateSection = (data) => api.post("/sections", data);
export const adminUpdateSection = (id, data) =>
  api.put(`/sections/${id}`, data);
export const adminDeleteSection = (id) => api.delete(`/sections/${id}`);
