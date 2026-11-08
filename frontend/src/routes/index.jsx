// ============================================================
// routes/index.jsx
// Root route configuration.
// Composes public routes, admin login, and protected admin routes.
// ============================================================

import { useRoutes } from "react-router-dom";
import { lazy, Suspense } from "react";
import publicRoutes from "./publicRoutes";
import adminRoutes from "./adminRoutes";
import PageLoader from "@components/ui/PageLoader";

const LoginPage = lazy(() => import("@pages/admin/LoginPage"));

export default function AppRoutes() {
  return useRoutes([
    // ---- Public website ----------------------------------
    publicRoutes,

    // ---- Admin login (not inside ProtectedRoute) ---------
    {
      path: "admin/login",
      element: (
        <Suspense fallback={<PageLoader />}>
          <LoginPage />
        </Suspense>
      ),
    },

    // ---- Protected admin area ----------------------------
    adminRoutes,
  ]);
}
