// ============================================================
// api.js
// Configured Axios instance used by all service modules.
//
// Features:
//  - Attaches JWT from authStore on every request
//  - Attaches anonymous X-Visitor-Id header (for analytics)
//  - Auto-redirects to /admin/login on 401
//  - Normalises error shape for consistent handling in UI
// ============================================================

import axios from "axios";

const BASE_URL = import.meta.env.VITE_API_URL || "/api";

// ---- Anonymous visitor ID ---------------------------------
// Generated once per browser session and persisted in
// sessionStorage. Used only for analytics (no PII).
const getVisitorId = () => {
  const key = "chk_vid";
  let id = sessionStorage.getItem(key);
  if (!id) {
    id = crypto.randomUUID();
    sessionStorage.setItem(key, id);
  }
  return id;
};

// ---- Axios instance ---------------------------------------
const api = axios.create({
  baseURL: BASE_URL,
  timeout: 15_000,
  headers: { "Content-Type": "application/json" },
});

// ---- Request interceptor ----------------------------------
api.interceptors.request.use((config) => {
  // Attach JWT token (if present in localStorage via authStore)
  const token = localStorage.getItem("chk_token");
  if (token) config.headers.Authorization = `Bearer ${token}`;

  // Attach anonymous visitor ID for analytics
  config.headers["X-Visitor-Id"] = getVisitorId();

  return config;
});

// ---- Response interceptor ---------------------------------
api.interceptors.response.use(
  (response) => response.data, // unwrap { success, data, meta }

  (error) => {
    const status = error.response?.status;
    const payload = error.response?.data;

    // Auto-logout on expired/invalid token
    if (status === 401) {
      const isAuthRoute = error.config?.url?.includes("/auth/");
      if (!isAuthRoute) {
        localStorage.removeItem("chk_token");
        window.location.href = "/admin/login";
      }
    }

    // Normalise error for callers
    const normalised = {
      status,
      code: payload?.error?.code || "NETWORK_ERROR",
      message:
        payload?.error?.message ||
        error.message ||
        "An unexpected error occurred.",
      details: payload?.error?.details || null,
    };

    return Promise.reject(normalised);
  },
);

export default api;
