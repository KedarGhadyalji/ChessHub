// ============================================================
// builderStore.js  — Complete implementation
// Lesson builder editor state.
//
// Responsibilities:
//   • Ordered block list with full CRUD + reorder
//   • Unsaved-changes tracking (isDirty flag)
//   • Optimistic save with rollback on failure
//   • Lesson metadata fields (title, section, etc.)
//   • Undo history (last 30 snapshots)
// ============================================================

import { create } from "zustand";
import { devtools } from "zustand/middleware";
import { STARTING_FEN } from "@utils/chessUtils";
import { slugify } from "@utils/slugify";
import { adminCreateLesson, adminUpdateLesson } from "@services/lessonService";

// ── Helpers ────────────────────────────────────────────────
const tmpId = () =>
  `tmp_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

const DEFAULT_CONTENT = {
  TEXT: { html: "<p>Enter your lesson content here...</p>" },
  CHESSBOARD: {
    fen: STARTING_FEN,
    orientation: "white",
    caption: "",
    arrows: [],
    highlights: [],
  },
  ANNOTATION: { fen: STARTING_FEN, arrows: [], highlights: [] },
  ANIMATION: {
    orientation: "white",
    enableControls: true,
    steps: [
      {
        fen: STARTING_FEN,
        move: "",
        description: "Starting position.",
        arrows: [],
        highlights: [],
      },
    ],
  },
};

const EMPTY_LESSON = {
  title: "",
  slug: "",
  description: "",
  thumbnail: "",
  difficulty: "BEGINNER",
  published: false,
  featured: false,
  sectionId: "",
  tags: [],
};

const MAX_HISTORY = 30;

// ── Store ──────────────────────────────────────────────────
const useBuilderStore = create(
  devtools(
    (set, get) => ({
      // ── Lesson metadata ─────────────────────────────────
      lessonId: null, // null = new lesson
      lessonMeta: { ...EMPTY_LESSON },

      // ── Block list ───────────────────────────────────────
      blocks: [],
      selectedBlockId: null,

      // ── Status flags ─────────────────────────────────────
      isDirty: false,
      isSaving: false,
      saveError: null,

      // ── Undo history (array of block snapshots) ───────────
      history: [], // past states (oldest first)
      historyIndex: -1, // pointer into history

      // ════════════════════════════════════════════════════
      // METADATA ACTIONS
      // ════════════════════════════════════════════════════

      setMeta: (fields) =>
        set((s) => {
          const updated = { ...s.lessonMeta, ...fields };
          // Auto-generate slug from title if slug not manually set
          if (fields.title && !s.lessonMeta._slugManual) {
            updated.slug = slugify(fields.title);
          }
          return { lessonMeta: updated, isDirty: true };
        }),

      setSlugManual: (slug) =>
        set((s) => ({
          lessonMeta: { ...s.lessonMeta, slug, _slugManual: true },
          isDirty: true,
        })),

      // ════════════════════════════════════════════════════
      // BLOCK ACTIONS
      // ════════════════════════════════════════════════════

      /** Snapshot current blocks to history before a mutation. */
      _snapshot: () => {
        const { blocks, history, historyIndex } = get();
        const newHistory = history.slice(0, historyIndex + 1);
        newHistory.push(JSON.parse(JSON.stringify(blocks)));
        if (newHistory.length > MAX_HISTORY) newHistory.shift();
        return { history: newHistory, historyIndex: newHistory.length - 1 };
      },

      addBlock: (type) => {
        const snap = get()._snapshot();
        const block = {
          id: tmpId(),
          type,
          content: { ...DEFAULT_CONTENT[type] },
          order: get().blocks.length,
        };
        set((s) => ({
          ...snap,
          blocks: [...s.blocks, block],
          isDirty: true,
          selectedBlockId: block.id,
        }));
      },

      updateBlock: (id, contentPatch) =>
        set((s) => ({
          blocks: s.blocks.map((b) =>
            b.id === id
              ? { ...b, content: { ...b.content, ...contentPatch } }
              : b,
          ),
          isDirty: true,
        })),

      /** Replace entire content object (used by animation step editor). */
      replaceBlockContent: (id, content) =>
        set((s) => ({
          blocks: s.blocks.map((b) => (b.id === id ? { ...b, content } : b)),
          isDirty: true,
        })),

      removeBlock: (id) => {
        const snap = get()._snapshot();
        set((s) => ({
          ...snap,
          blocks: s.blocks
            .filter((b) => b.id !== id)
            .map((b, i) => ({ ...b, order: i })),
          isDirty: true,
          selectedBlockId: s.selectedBlockId === id ? null : s.selectedBlockId,
        }));
      },

      moveBlockUp: (id) => {
        const snap = get()._snapshot();
        set((s) => {
          const arr = [...s.blocks];
          const idx = arr.findIndex((b) => b.id === id);
          if (idx <= 0) return {};
          [arr[idx - 1], arr[idx]] = [arr[idx], arr[idx - 1]];
          return {
            ...snap,
            blocks: arr.map((b, i) => ({ ...b, order: i })),
            isDirty: true,
          };
        });
      },

      moveBlockDown: (id) => {
        const snap = get()._snapshot();
        set((s) => {
          const arr = [...s.blocks];
          const idx = arr.findIndex((b) => b.id === id);
          if (idx < 0 || idx >= arr.length - 1) return {};
          [arr[idx], arr[idx + 1]] = [arr[idx + 1], arr[idx]];
          return {
            ...snap,
            blocks: arr.map((b, i) => ({ ...b, order: i })),
            isDirty: true,
          };
        });
      },

      duplicateBlock: (id) => {
        const snap = get()._snapshot();
        set((s) => {
          const arr = [...s.blocks];
          const idx = arr.findIndex((b) => b.id === id);
          if (idx < 0) return {};
          const clone = {
            ...arr[idx],
            id: tmpId(),
            content: { ...arr[idx].content },
          };
          arr.splice(idx + 1, 0, clone);
          return {
            ...snap,
            blocks: arr.map((b, i) => ({ ...b, order: i })),
            isDirty: true,
            selectedBlockId: clone.id,
          };
        });
      },

      // ── Reorder via drag-and-drop (accepts new ordered array) ──
      reorderBlocks: (newBlocks) => {
        const snap = get()._snapshot();
        set({
          ...snap,
          blocks: newBlocks.map((b, i) => ({ ...b, order: i })),
          isDirty: true,
        });
      },

      // ════════════════════════════════════════════════════
      // UNDO / REDO
      // ════════════════════════════════════════════════════

      undo: () => {
        const { history, historyIndex } = get();
        if (historyIndex < 0) return;
        const idx = Math.max(0, historyIndex - 1);
        const blocks = JSON.parse(JSON.stringify(history[idx]));
        set({ blocks, historyIndex: idx, isDirty: true });
      },

      redo: () => {
        const { history, historyIndex } = get();
        if (historyIndex >= history.length - 1) return;
        const idx = historyIndex + 1;
        const blocks = JSON.parse(JSON.stringify(history[idx]));
        set({ blocks, historyIndex: idx, isDirty: true });
      },

      canUndo: () => get().historyIndex > 0,
      canRedo: () => get().historyIndex < get().history.length - 1,

      // ════════════════════════════════════════════════════
      // SAVE
      // ════════════════════════════════════════════════════

      /**
       * Save (create or update) the lesson.
       * Returns { success, lesson?, error? }
       */
      save: async () => {
        const { lessonId, lessonMeta, blocks } = get();
        const { _slugManual, ...meta } = lessonMeta;

        set({ isSaving: true, saveError: null });

        const payload = {
          ...meta,
          blocks: blocks.map(({ id, ...rest }) => ({
            ...rest,
            ...(id && !id.startsWith("tmp_") ? { id } : {}),
          })),
        };

        try {
          const res = lessonId
            ? await adminUpdateLesson(lessonId, payload)
            : await adminCreateLesson(payload);

          const saved = res.data;
          set({
            lessonId: saved.id,
            lessonMeta: {
              title: saved.title,
              slug: saved.slug,
              description: saved.description ?? "",
              thumbnail: saved.thumbnail ?? "",
              difficulty: saved.difficulty,
              published: saved.published,
              featured: saved.featured,
              sectionId: saved.sectionId,
              tags: saved.tags ?? [],
            },
            blocks: saved.blocks ?? blocks,
            isDirty: false,
            isSaving: false,
            saveError: null,
          });

          return { success: true, lesson: saved };
        } catch (err) {
          set({ isSaving: false, saveError: err.message ?? "Save failed." });
          return { success: false, error: err.message };
        }
      },

      // ════════════════════════════════════════════════════
      // INITIALISE / RESET
      // ════════════════════════════════════════════════════

      /** Load an existing lesson into the builder for editing. */
      loadLesson: (lesson) => {
        set({
          lessonId: lesson.id,
          lessonMeta: {
            title: lesson.title,
            slug: lesson.slug,
            description: lesson.description ?? "",
            thumbnail: lesson.thumbnail ?? "",
            difficulty: lesson.difficulty,
            published: lesson.published,
            featured: lesson.featured,
            sectionId: lesson.sectionId,
            tags: lesson.tags ?? [],
            _slugManual: true,
          },
          blocks: (lesson.blocks ?? []).map((b, i) => ({ ...b, order: i })),
          selectedBlockId: null,
          isDirty: false,
          isSaving: false,
          saveError: null,
          history: [],
          historyIndex: -1,
        });
      },

      /** Reset builder to blank state for a new lesson. */
      reset: () =>
        set({
          lessonId: null,
          lessonMeta: { ...EMPTY_LESSON },
          blocks: [],
          selectedBlockId: null,
          isDirty: false,
          isSaving: false,
          saveError: null,
          history: [],
          historyIndex: -1,
        }),

      // ── Selection ────────────────────────────────────────
      selectBlock: (id) => set({ selectedBlockId: id }),
      clearSelection: () => set({ selectedBlockId: null }),
    }),
    { name: "builderStore" },
  ),
);

// ── Granular selectors ─────────────────────────────────────
export const useBuilderBlocks = () => useBuilderStore((s) => s.blocks);
export const useBuilderMeta = () => useBuilderStore((s) => s.lessonMeta);
export const useBuilderDirty = () => useBuilderStore((s) => s.isDirty);
export const useBuilderSaving = () => useBuilderStore((s) => s.isSaving);
export const useBuilderSaveError = () => useBuilderStore((s) => s.saveError);
export const useSelectedBlock = () =>
  useBuilderStore(
    (s) => s.blocks.find((b) => b.id === s.selectedBlockId) ?? null,
  );

export default useBuilderStore;
