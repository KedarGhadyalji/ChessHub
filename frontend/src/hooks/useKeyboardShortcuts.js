// ============================================================
// useKeyboardShortcuts.js
// Global keyboard shortcut handler for the lesson builder.
// Attach once in LessonBuilderShell.
// ============================================================

import { useEffect } from "react";

/**
 * @param {Object} shortcuts  { 'ctrl+s': fn, 'ctrl+z': fn, ... }
 */
export default function useKeyboardShortcuts(shortcuts) {
  useEffect(() => {
    const handler = (e) => {
      const key = [
        e.ctrlKey || e.metaKey ? "ctrl" : null,
        e.shiftKey ? "shift" : null,
        e.key.toLowerCase(),
      ]
        .filter(Boolean)
        .join("+");

      const fn = shortcuts[key];
      if (fn) {
        e.preventDefault();
        fn(e);
      }
    };

    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [shortcuts]);
}
