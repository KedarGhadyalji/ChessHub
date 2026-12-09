// ============================================================
// lessonService.js
// API calls for Lesson resources.
// All methods return the unwrapped data object from the API.
// ============================================================

import api from "./api";

/** List published lessons with optional filters */
export const getLessons = (params = {}) => api.get("/lessons", { params });

/** Get featured lessons for homepage */
export const getFeaturedLessons = (limit = 6) =>
  api.get("/lessons/featured", { params: { limit } });

/** Get recently updated lessons */
export const getRecentLessons = (limit = 6) =>
  api.get("/lessons/recent", { params: { limit } });

/** Get a single published lesson by slug (includes blocks + related
 * lessons). Pass previewToken to view an unpublished draft via a
 * shared preview link. */
export const getLessonBySlug = (slug, previewToken = null) =>
  api.get(`/lessons/${slug}`, {
    params: previewToken ? { preview: previewToken } : undefined,
  });

/** Get every distinct tag currently used by a published lesson */
export const getLessonTags = () => api.get("/lessons/tags");

/** Record a lesson view event */
export const recordView = (slug) => api.post(`/lessons/${slug}/view`);

// ---- Admin ------------------------------------------------

/** Admin: list all lessons (published + draft) */
export const adminGetLessons = (params = {}) =>
  api.get("/lessons/admin/all", { params });

/** Admin: get lesson by ID */
export const adminGetLesson = (id) => api.get(`/lessons/admin/${id}`);

/** Admin: create lesson */
export const adminCreateLesson = (data) => api.post("/lessons/admin", data);

/** Admin: update lesson */
export const adminUpdateLesson = (id, data) =>
  api.put(`/lessons/admin/${id}`, data);

/** Admin: delete lesson */
export const adminDeleteLesson = (id) => api.delete(`/lessons/admin/${id}`);

/** Admin: clone a lesson (and its blocks) as a new unpublished draft */
export const adminDuplicateLesson = (id) =>
  api.post(`/lessons/admin/${id}/duplicate`);

/** Admin: generate (or replace) a shareable draft-preview link token */
export const adminCreatePreviewLink = (id) =>
  api.post(`/lessons/admin/${id}/preview-link`);

/** Admin: revoke a lesson's draft-preview link */
export const adminRevokePreviewLink = (id) =>
  api.delete(`/lessons/admin/${id}/preview-link`);

/** Admin: get lesson stats */
export const getLessonStats = () => api.get("/lessons/stats");
