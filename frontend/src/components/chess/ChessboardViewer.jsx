// ============================================================
// ChessboardViewer.jsx
// LAYER 4 — Thin read-only wrapper around ChessBoard (Layer 3).
//
// The only things this file adds on top of the raw ChessBoard
// primitive are the optional caption line underneath, and the
// board's max-width — both shared presentation shared by all
// three lesson block viewers (ChessboardBlock, AnnotationBlock,
// AnimationBlock), so they live here once instead of being
// duplicated (and drifting out of sync with each other) three
// times. Sizing lives here specifically so every board a lesson
// shows is the same, generously large size by default.
//
// Contains NO chess logic and NO react-chessboard import —
// everything chess-related is delegated to ChessBoard.
// ============================================================

import ChessBoard from "./ChessBoard";

export default function ChessboardViewer({
  fen,
  orientation = "white",
  arrows = [],
  highlights = [],
  caption,
  interactive = false,
  onPieceDrop,
  // Optional — forwarded straight through to ChessBoard. Not
  // populated by any current lesson content (the block data model
  // doesn't yet store per-step from/to squares), but supported here
  // so a future data-model update can light these up with zero
  // changes to this component.
  lastMove = null,
  checkSquare = null,
}) {
  return (
    <div className="w-full max-w-[640px] mx-auto flex flex-col items-center gap-3">
      <ChessBoard
        fen={fen}
        orientation={orientation}
        arrows={arrows}
        highlights={highlights}
        interactive={interactive}
        onPieceDrop={onPieceDrop}
        lastMove={lastMove}
        checkSquare={checkSquare}
      />
      {caption && (
        <p className="text-xs text-muted-foreground text-center italic max-w-sm px-2">
          {caption}
        </p>
      )}
    </div>
  );
}
