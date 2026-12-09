// ============================================================
// useLesson.js
// Fetches a single lesson by slug and manages loading state.
// Wraps lessonStore.fetchLesson for component convenience.
// ============================================================

import { useEffect } from "react";
import useLessonStore from "@store/lessonStore";

/**
 * @param {string} slug - lesson slug from URL params
 * @returns {{ lesson, blocks, isLoading, error }}
 */
const useLesson = (slug) => {
  const { lesson, blocks, isLoading, error, fetchLesson, clearLesson } =
    useLessonStore();

  useEffect(() => {
    if (slug) fetchLesson(slug);
    return () => clearLesson();
  }, [slug]);

  return { lesson, blocks, isLoading, error };
};

export default useLesson;
