// ============================================================
// suggestionService.js
// ============================================================
import api from "./api";

export const submitSuggestion = (data) => api.post("/suggestions", data);
export const adminGetSuggestions = (params = {}) =>
  api.get("/suggestions", { params });
export const adminUpdateSuggestion = (id, data) =>
  api.put(`/suggestions/${id}`, data);
export const adminDeleteSuggestion = (id) => api.delete(`/suggestions/${id}`);
