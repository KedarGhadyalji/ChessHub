// ============================================================
// ChessboardEditor.jsx
// LAYER 4 — Feature component. Composed entirely from the
// foundation: useChessEngine (Layer 2) + ChessBoard (Layer 3).
//
// This file contains NO chess.js, NO react-chessboard, and NO
// hand-written FEN parsing. It only:
//   - calls useChessEngine() for state and interaction data
//   - renders <ChessBoard> for the visual board
//   - adds UI chrome around it (FEN input, buttons, turn label,
//     check banner, premove banner, play/setup mode toggle)
//
// ── Play mode vs setup mode ──────────────────────────────────
// PLAY mode (default): dragging makes real, rule-validated chess
// moves, exactly as before.
//
// SETUP mode: a piece palette appears above/below the board.
// Drag any piece from the palette onto the board to place it, drag
// a board piece to reposition it freely, or drag a board piece off
// the board to remove it — none of this is legality-checked, since
// a study position doesn't need to be reachable through real play.
// Clicking "Clear board" drops you straight into setup mode, since
// an empty board is only useful if you can immediately place back
// the specific pieces the position needs.
// ============================================================

import { useState, useEffect, useRef } from "react";
import {
  RotateCcw,
  RefreshCw,
  Copy,
  Trash2,
  Undo2,
  AlertTriangle,
  Clock,
  X,
  Hammer,
  Play,
} from "lucide-react";
import Button from "@components/ui/Button";
import ChessBoard from "./ChessBoard";
import useChessEngine from "@hooks/useChessEngine";
import useUiStore from "@store/uiStore";
import { cn } from "@utils/cn";

export default function ChessboardEditor({
  fen: propFen,
  orientation = "white",
  onFenChange,
  onOrientationChange,
  onMoveApplied,
}) {
  // Layer 2 — the engine hook owns all chess state AND all
  // chess.com-style interaction state (lastMove, premove, check,
  // legal-move lookup) for this board, plus the setup-mode piece
  // placement actions (placePiece / removePieceAt / movePieceFree).
  const {
    fen,
    turn,
    error,
    canUndo,
    isCheck,
    lastMove,
    premove,
    checkSquare,
    move,
    loadFen,
    reset,
    clear,
    undo,
    clearPremove,
    setHoverSquare,
    getLegalTargets,
    placePiece,
    removePieceAt,
    movePieceFree,
  } = useChessEngine(propFen);

  // "play" — drag pieces to make real, rule-validated moves.
  // "setup" — palette + free placement, for building study positions.
  const [mode, setMode] = useState("play");

  // Local, purely visual drag state — which squares to highlight
  // as legal targets while a piece is being dragged. This lives
  // here (Layer 4), not in the engine hook, because it's UI-only
  // and has no bearing on chess state.
  const [dragTargets, setDragTargets] = useState([]);
  const [hoverSq, setHoverSq] = useState(null);

  const [inputText, setInputText] = useState(fen);
  const toast = useUiStore((s) => s.toast);

  useEffect(() => {
    setInputText(fen);
  }, [fen]);

  // Notify parent whenever the engine's FEN changes — but skip the
  // very first render. Without this guard, mounting this component
  // (e.g. just clicking a block to select it) would fire onFenChange
  // with the unchanged initial FEN and falsely mark the lesson dirty.
  const mounted = useRef(false);
  useEffect(() => {
    if (!mounted.current) {
      mounted.current = true;
      return;
    }
    onFenChange?.(fen);
  }, [fen]); // eslint-disable-line react-hooks/exhaustive-deps

  // Separately from onFenChange (which fires for setup-mode edits
  // too), tell the parent specifically when a real move was made —
  // useful for callers that want the move's details (e.g. the
  // animation step editor auto-filling its "move" label AND
  // auto-generating a move arrow when a step's position is built
  // by dragging instead of typing SAN by hand).
  useEffect(() => {
    if (lastMove?.san) {
      onMoveApplied?.({
        san: lastMove.san,
        from: lastMove.from,
        to: lastMove.to,
        fen,
      });
    }
  }, [lastMove]); // eslint-disable-line react-hooks/exhaustive-deps

  // ── Drag lifecycle → legal-move highlighting (play mode only) ─
  // react-chessboard calls onPieceDragBegin(piece, sourceSquare)
  // the instant a drag starts. We ask the engine for legal targets
  // from that square and hand them to ChessBoard to render as
  // dots (quiet moves) / rings (captures) — exactly the chess.com
  // drag-preview convention.
  function handleDragBegin(piece, sourceSquare) {
    setDragTargets(getLegalTargets(sourceSquare));
  }

  function handleDragEnd() {
    setDragTargets([]);
    setHoverSq(null);
  }

  // Hover ring only means something while actively dragging —
  // outside of a drag it would just be visual noise.
  function handleMouseOverSquare(square) {
    if (dragTargets.length > 0) setHoverSq(square);
  }

  function handleMouseOutSquare() {
    setHoverSq(null);
  }

  // ── Drag and drop → real chess move validation (play mode) ──
  // ChessBoard forwards (source, target, piece) from react-chessboard.
  // We only need source/target; chess.js infers the piece itself.
  function handlePieceDrop(sourceSquare, targetSquare) {
    return move(sourceSquare, targetSquare, "q");
  }

  // ── Setup mode drop → free placement, no legality check ─────
  function handleSetupDrop({ isSparePiece, pieceType, sourceSquare, targetSquare }) {
    if (isSparePiece) {
      if (targetSquare) placePiece(targetSquare, pieceType);
      return;
    }
    if (targetSquare) {
      movePieceFree(sourceSquare, targetSquare);
    } else {
      removePieceAt(sourceSquare);
    }
  }

  function enterSetupMode() {
    setDragTargets([]);
    setHoverSq(null);
    setMode("setup");
  }

  function handleClear() {
    clear();
    enterSetupMode();
  }

  function exitSetupMode() {
    setMode("play");
  }

  // ── FEN input ────────────────────────────────────────────────
  function handleInputCommit() {
    const val = inputText.trim();
    if (!val || val === fen) return;
    loadFen(val); // sets the hook's `error` state on failure
  }

  function handleKeyDown(e) {
    if (e.key === "Enter") {
      e.preventDefault();
      handleInputCommit();
    }
  }

  function handleCopy() {
    navigator.clipboard
      .writeText(fen)
      .then(() => toast("Copied", "FEN copied to clipboard", "success"));
  }

  const isSetup = mode === "setup";

  return (
    <div className="space-y-4">
      {/* ── Mode toggle ──────────────────────────────────────── */}
      <div className="flex gap-2">
        <button
          onClick={exitSetupMode}
          className={cn(
            "flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-md border text-xs font-medium transition-colors",
            !isSetup
              ? "border-primary bg-primary/10 text-primary"
              : "border-border text-muted-foreground hover:border-primary/40",
          )}
        >
          <Play className="w-3.5 h-3.5" />
          Play mode
        </button>
        <button
          onClick={enterSetupMode}
          className={cn(
            "flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-md border text-xs font-medium transition-colors",
            isSetup
              ? "border-primary bg-primary/10 text-primary"
              : "border-border text-muted-foreground hover:border-primary/40",
          )}
        >
          <Hammer className="w-3.5 h-3.5" />
          Setup mode
        </button>
      </div>

      {/* ── Check banner (play mode only — irrelevant mid-setup) ── */}
      {!isSetup && isCheck && (
        <div className="flex items-center gap-2 rounded-lg bg-destructive/10 border border-destructive/20 px-3 py-2">
          <AlertTriangle className="w-4 h-4 text-destructive shrink-0" />
          <span className="text-xs font-medium text-destructive">
            {turn === "w" ? "White" : "Black"} is in check
          </span>
        </div>
      )}

      {/* ── Premove banner ────────────────────────────────── */}
      {!isSetup && premove && (
        <div className="flex items-center gap-2 rounded-lg bg-amber-500/10 border border-amber-500/20 px-3 py-2">
          <Clock className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
          <span className="text-xs font-medium text-amber-700 dark:text-amber-400 flex-1">
            Premove queued:{" "}
            <span className="font-mono">
              {premove.from} → {premove.to}
            </span>{" "}
            — will play automatically once legal.
          </span>
          <button
            onClick={clearPremove}
            className="text-amber-700 dark:text-amber-400 hover:text-destructive transition-colors shrink-0"
            title="Cancel premove"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* ── Setup mode hint ─────────────────────────────────── */}
      {isSetup && (
        <div className="flex items-center gap-2 rounded-lg bg-primary/5 border border-primary/20 px-3 py-2">
          <Hammer className="w-4 h-4 text-primary shrink-0" />
          <span className="text-xs font-medium text-primary">
            Drag pieces from the palette onto the board to place them, drag a
            board piece off the board to remove it. No move legality is
            checked.
          </span>
        </div>
      )}

      {/* ── Board ─────────────────────────────────────────── */}
      {isSetup ? (
        <ChessBoard
          fen={fen}
          orientation={orientation}
          showSparePieces
          onSetupDrop={handleSetupDrop}
        />
      ) : (
        <ChessBoard
          fen={fen}
          orientation={orientation}
          interactive
          onPieceDrop={handlePieceDrop}
          onPieceDragBegin={handleDragBegin}
          onPieceDragEnd={handleDragEnd}
          onMouseOverSquare={handleMouseOverSquare}
          onMouseOutSquare={handleMouseOutSquare}
          lastMove={lastMove}
          premove={premove}
          checkSquare={checkSquare}
          moveTargets={dragTargets}
          hoverSquare={hoverSq}
        />
      )}

      {/* ── Turn indicator + undo ───────────────────────────── */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span
            className="w-3 h-3 rounded-full border-2 border-border"
            style={{ backgroundColor: turn === "w" ? "#fff" : "#111" }}
          />
          <span className="text-xs text-muted-foreground font-medium">
            {isSetup
              ? `${turn === "w" ? "White" : "Black"} to move once you switch to play`
              : `${turn === "w" ? "White" : "Black"} to move`}
          </span>
        </div>
        <Button
          variant="ghost"
          size="sm"
          onClick={undo}
          disabled={!canUndo}
          className="text-xs h-7"
          leftIcon={<Undo2 className="w-3.5 h-3.5" />}
        >
          Undo
        </Button>
      </div>

      {/* ── FEN input ─────────────────────────────────────── */}
      <div className="space-y-1.5">
        <label className="text-xs font-medium text-muted-foreground">
          FEN — paste any position to set up a custom study
        </label>
        <div className="flex gap-2">
          <input
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            onKeyDown={handleKeyDown}
            onBlur={handleInputCommit}
            spellCheck={false}
            autoCorrect="off"
            autoCapitalize="off"
            className={cn(
              "flex-1 h-9 px-3 rounded-md border border-input bg-background",
              "text-xs font-mono text-foreground placeholder:text-muted-foreground",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              error && "border-destructive",
            )}
            placeholder="Paste FEN and press Enter…"
          />
          <Button
            variant="outline"
            size="icon"
            onClick={handleCopy}
            title="Copy current FEN"
          >
            <Copy className="w-3.5 h-3.5" />
          </Button>
        </div>
        {error ? (
          <p className="text-xs text-destructive">{error}</p>
        ) : (
          <p className="text-xs text-muted-foreground">
            Press{" "}
            <kbd className="px-1 py-0.5 rounded bg-muted border border-border text-[10px] font-mono">
              Enter
            </kbd>{" "}
            to load
          </p>
        )}
      </div>

      {/* ── Controls ──────────────────────────────────────── */}
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" size="sm" onClick={reset}>
          <RefreshCw className="w-3.5 h-3.5" />
          Starting position
        </Button>
        <Button variant="outline" size="sm" onClick={handleClear}>
          <Trash2 className="w-3.5 h-3.5" />
          Clear board
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={() =>
            onOrientationChange?.(orientation === "white" ? "black" : "white")
          }
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Flip board
        </Button>
      </div>

      <p className="text-xs text-muted-foreground leading-relaxed">
        {isSetup ? (
          <>
            <span className="font-medium">Setup mode:</span> drag pieces from
            the palette to place them anywhere, reposition pieces already on
            the board freely, or drag a piece off the board to remove it —
            nothing here is rule-checked, so any position is allowed. Switch
            to <span className="font-medium">Play mode</span> once the
            position is ready to make real moves from it.
          </>
        ) : (
          <>
            <span className="font-medium">How it works:</span> drag pieces to
            make real, rule-validated chess moves — just like chess.com.
            Legal destinations are highlighted while dragging, illegal moves
            are rejected automatically, and a move attempted out of turn is
            queued as a premove that fires the instant it becomes legal. To
            set up a specific study position, use{" "}
            <span className="font-medium">Setup mode</span> above, or paste a
            FEN string and press Enter.
          </>
        )}
      </p>
    </div>
  );
}
