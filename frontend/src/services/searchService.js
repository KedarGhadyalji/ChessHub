// ============================================================
// searchService.js
// ============================================================
import api from "./api";

export const search = (q, params = {}) =>
  api.get("/search", { params: { q, ...params } });
