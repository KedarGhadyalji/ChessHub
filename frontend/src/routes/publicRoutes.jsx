// ============================================================
// publicRoutes.jsx
// Route definitions for the public-facing website.
// All wrapped in PublicLayout (Navbar + Footer).
// ============================================================

import { lazy, Suspense } from "react";
import PublicLayout from "@layouts/PublicLayout";
import PageLoader from "@components/ui/PageLoader";

// Lazy-load pages for code splitting
const HomePage = lazy(() => import("@pages/public/HomePage"));
const LessonsPage = lazy(() => import("@pages/public/LessonsPage"));
const LessonViewerPage = lazy(() => import("@pages/public/LessonViewerPage"));
const SearchPage = lazy(() => import("@pages/public/SearchPage"));
const ContactPage = lazy(() => import("@pages/public/ContactPage"));
const NotFoundPage = lazy(() => import("@pages/public/NotFoundPage"));

const withSuspense = (Component) => (
  <Suspense fallback={<PageLoader />}>
    <Component />
  </Suspense>
);

const publicRoutes = {
  element: <PublicLayout />,
  children: [
    { index: true, element: withSuspense(HomePage) },
    { path: "lessons", element: withSuspense(LessonsPage) },
    { path: "lessons/:slug", element: withSuspense(LessonViewerPage) },
    { path: "search", element: withSuspense(SearchPage) },
    { path: "contact", element: withSuspense(ContactPage) },
    { path: "*", element: withSuspense(NotFoundPage) },
  ],
};

export default publicRoutes;
