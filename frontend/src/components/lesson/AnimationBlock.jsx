// ============================================================
// AnimationBlock.jsx
// Public lesson viewer — step-through animation block.
//
// ── Animation + annotation combined (optional independently) ──
// Each step may carry its own `arrows`/`highlights`, so a move
// sequence can show the same explanatory annotations (key move,
// threat, plan, etc.) that a standalone ANNOTATION block shows —
// no need to choose one or the other.
//
// `content.enableControls` (default true) toggles whether the
// step-through UI (dots, prev/next/restart) renders at all. When
// false, this block just displays its first step's position (with
// that step's annotations) as a static board — i.e. animation
// becomes optional while annotations stay available either way.
//
// ── Zustand v5 infinite-loop fix ─────────────────────────────
// Zustand v5's React binding (`useStore`) wires selectors straight
// into React's `useSyncExternalStore` with NO equality check:
//   useSyncExternalStore(subscribe, () => selector(api.getState()))
// A selector that returns a brand-new object/array literal every
// call — e.g. `useLessonStore((s) => ({ a: s.a, b: s.b }))` — makes
// `getSnapshot()` return a different reference on every invocation
// even when nothing in the store actually changed. React treats
// that as "the store changed", re-renders immediately, calls the
// selector again, gets yet another new object, and repeats forever
// — this is exactly the infinite loop the preview was hitting.
//
// Fix: wrap multi-field selectors in `useShallow` (from
// 'zustand/react/shallow'), which shallow-compares the returned
// object's fields and only produces a new snapshot when a field's
// value actually changed.
// ============================================================

import { ChevronLeft, ChevronRight, RotateCcw } from "lucide-react";
import { useShallow } from "zustand/react/shallow";
import ChessboardViewer from "@components/chess/ChessboardViewer";
import Button from "@components/ui/Button";
import useLessonStore from "@store/lessonStore";
import { cn } from "@utils/cn";
import { STARTING_FEN } from "@utils/chessUtils";

export default function AnimationBlock({ blockId, content }) {
  const steps = content?.steps ?? [];
  const orientation = content?.orientation ?? "white";
  const enableControls = content?.enableControls ?? true;

  // Single selector — reads step index AND actions together so
  // they are always in sync with the same render cycle. Wrapped in
  // useShallow so it only triggers a re-render when one of these
  // specific fields actually changes, instead of on every store
  // notification (see infinite-loop note above).
  const { currentIdx, next, prev, restart } = useLessonStore(
    useShallow((s) => ({
      currentIdx: s.animationSteps[blockId] ?? 0,
      next: s.nextStep,
      prev: s.prevStep,
      restart: s.restartStep,
    })),
  );

  if (!steps.length) return null;

  // Animation disabled → always show the first step, statically,
  // with its annotations. Stepping actions never get wired up.
  const safeIdx = enableControls
    ? Math.min(Math.max(currentIdx, 0), steps.length - 1)
    : 0;
  const currentStep = steps[safeIdx];
  const isFirst = safeIdx === 0;
  const isLast = safeIdx === steps.length - 1;

  return (
    <div className="rounded-xl bg-card border border-border p-4 sm:p-6 space-y-5">
      {/* Progress dots — clickable to jump to any step */}
      {enableControls && steps.length > 1 && (
        <div className="flex items-center justify-center gap-1.5 flex-wrap">
          {steps.map((_, i) => (
            <button
              key={i}
              aria-label={`Step ${i + 1}`}
              onClick={() => {
                const diff = i - safeIdx;
                if (diff > 0)
                  for (let d = 0; d < diff; d++) next(blockId, steps.length);
                if (diff < 0) for (let d = 0; d < -diff; d++) prev(blockId);
              }}
              className={cn(
                "rounded-full transition-all duration-200 cursor-pointer",
                i === safeIdx
                  ? "w-5 h-2.5 bg-primary"
                  : i < safeIdx
                    ? "w-2.5 h-2.5 bg-primary/40 hover:bg-primary/70"
                    : "w-2.5 h-2.5 bg-muted hover:bg-muted-foreground/40",
              )}
            />
          ))}
          <span className="ml-1 text-xs text-muted-foreground font-mono tabular-nums">
            {safeIdx + 1} / {steps.length}
          </span>
        </div>
      )}

      {/* Board — arrows/highlights are per-step, so animation and
          annotation render together automatically whenever a step
          has them. Either can be empty; both are optional. Sizing
          is owned by ChessboardViewer, shared with every other
          lesson block, so all boards are consistently large.

          IMPORTANT: key is stable (blockId only, not the step
          index). react-chessboard animates a piece sliding between
          two DIFFERENT `position` values on an already-mounted
          board — that's the whole mechanism smooth step-to-step
          transitions rely on. Keying on the step index forced a
          full remount every time you clicked Next, which throws
          that board instance away and mounts a brand new one already
          sitting at the new position — pieces just pop into place
          instead of sliding, which is exactly what wasn't smooth
          here. Keeping the key stable lets the SAME board instance
          receive the new `fen` as a prop update, so it animates. */}
      <ChessboardViewer
        key={blockId}
        fen={currentStep?.fen ?? STARTING_FEN}
        orientation={orientation}
        arrows={currentStep?.arrows ?? []}
        highlights={currentStep?.highlights ?? []}
      />

      {/* Step description */}
      {(currentStep?.move || currentStep?.description) && (
        <div className="rounded-lg bg-muted/40 border border-border px-4 py-3">
          <p className="text-sm text-foreground leading-relaxed">
            {currentStep.move && (
              <span className="font-mono font-semibold text-primary mr-2">
                {currentStep.move}
              </span>
            )}
            {currentStep.description}
          </p>
        </div>
      )}

      {/* Navigation */}
      {enableControls && steps.length > 1 && (
        <div className="flex items-center justify-center gap-3">
          <Button
            variant="outline"
            size="sm"
            onClick={() => restart(blockId)}
            disabled={isFirst}
            title="Back to start"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={() => prev(blockId)}
            disabled={isFirst}
          >
            <ChevronLeft className="w-4 h-4" />
            Previous
          </Button>

          <Button
            variant={isLast ? "secondary" : "default"}
            size="sm"
            onClick={() => next(blockId, steps.length)}
            disabled={isLast}
          >
            {isLast ? "Done" : "Next"}
            <ChevronRight className="w-4 h-4" />
          </Button>
        </div>
      )}
    </div>
  );
}
