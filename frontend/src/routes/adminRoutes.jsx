// ============================================================
// adminRoutes.jsx  — Final version
// ============================================================

import { lazy, Suspense } from "react";
import { Navigate } from "react-router-dom";
import ProtectedRoute from "./ProtectedRoute";
import AdminLayout from "@layouts/AdminLayout";
import PageLoader from "@components/ui/PageLoader";

const DashboardPage = lazy(() => import("@pages/admin/DashboardPage"));
const LessonsAdminPage = lazy(() => import("@pages/admin/LessonsAdminPage"));
const LessonNewPage = lazy(() => import("@pages/admin/LessonNewPage"));
const LessonEditPage = lazy(() => import("@pages/admin/LessonEditPage"));
const SectionsPage = lazy(() => import("@pages/admin/SectionsPage"));
const SuggestionsPage = lazy(() => import("@pages/admin/SuggestionsPage"));
const AnalyticsPage = lazy(() => import("@pages/admin/AnalyticsPage"));

const S = (C) => (
  <Suspense fallback={<PageLoader />}>
    <C />
  </Suspense>
);

const adminRoutes = {
  path: "admin",
  element: <ProtectedRoute />,
  children: [
    {
      element: <AdminLayout />,
      children: [
        { index: true, element: <Navigate to="/admin/dashboard" replace /> },
        { path: "dashboard", element: S(DashboardPage) },
        { path: "lessons", element: S(LessonsAdminPage) },
        { path: "lessons/new", element: S(LessonNewPage) },
        { path: "lessons/:id/edit", element: S(LessonEditPage) },
        { path: "sections", element: S(SectionsPage) },
        { path: "suggestions", element: S(SuggestionsPage) },
        { path: "analytics", element: S(AnalyticsPage) },
      ],
    },
  ],
};

export default adminRoutes;
