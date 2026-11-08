// ============================================================
// store/index.js
// Barrel export — import any store from '@store'
// e.g. import { useAuthStore, useUiStore } from '@store'
// ============================================================

export { default as useAuthStore } from "./authStore";
export { default as useLessonStore } from "./lessonStore";
export { default as useBuilderStore } from "./builderStore";
export { default as useUiStore } from "./uiStore";
export { default as useSectionStore } from "./sectionStore";
export { default as useAdminLessonStore } from "./adminLessonStore";
export { default as useSuggestionStore } from "./suggestionStore";
export { default as useAnalyticsStore } from "./analyticsStore";

// Named selectors re-exported for convenience
export {
  useAdmin,
  useIsAuthenticated,
  useIsInitialised,
  useAuthLoading,
  useAuthError,
} from "./authStore";

export {
  useCurrentLesson,
  useLessonBlocks,
  useLessonLoading,
  useLessonError,
  useFeaturedLessons,
  useRecentLessons,
  useSections,
  useLessonsPage,
} from "./lessonStore";

export {
  useBuilderBlocks,
  useBuilderMeta,
  useBuilderDirty,
  useBuilderSaving,
  useBuilderSaveError,
  useSelectedBlock,
} from "./builderStore";

export {
  useTheme,
  useToasts,
  useModal,
  useSidebarCollapsed,
  useSearchOpen,
  usePageLoading,
} from "./uiStore";

export {
  useSections as useSectionList,
  useSectionLoading,
} from "./sectionStore";

export {
  useOverview,
  useVisitorTrend,
  usePopularLessons,
} from "./analyticsStore";
