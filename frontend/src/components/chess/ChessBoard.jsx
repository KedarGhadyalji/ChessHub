// ============================================================
// ChessBoard.jsx
// LAYER 3 — Pure presentation. Zero chess logic inside this
// file. It renders react-chessboard, measures its own container
// for correct sizing, and forwards drag/hover events upward
// UNCHANGED. Every highlight shown here (last move, check,
// premove, legal-move targets) is computed by the caller
// (Layer 2's useChessEngine + Layer 4 component) and handed to
// this component as plain data — this file only knows how to
// paint squares, never why.
//
// This is the ONLY component in the app that imports
// react-chessboard directly.
//
// ── react-chessboard v5 NOTE ─────────────────────────────────
// v5 replaced the old flat prop API (position, arePiecesDraggable,
// onPieceDrop(source, target, piece), customSquareStyles, boardWidth,
// ...) with a single `options={{ ... }}` object using renamed keys
// (position, allowDragging, onPieceDrop({piece, sourceSquare,
// targetSquare}), squareStyles, ...) and no boardWidth prop at all —
// the board is now purely CSS-responsive (width: 100% of its
// container, with each square using aspect-ratio: 1/1 so row height
// follows column width automatically). This file adapts the
// library's v5 shape back to the simple flat prop contract the rest
// of the app (Layer 4) already expects, so nothing upstream needs
// to change.
//
// ── DEBUG LOGGING ────────────────────────────────────────────
// DEBUG_BOARD below gates a temporary console log of the raw
// piece-drop event as it leaves react-chessboard, before any
// engine validation happens — useful for confirming the drop
// actually fired. Flip to false before shipping.
// ============================================================

import { useRef } from "react";
import { Chessboard, ChessboardProvider, SparePiece } from "react-chessboard";
import { STARTING_FEN } from "@utils/chessEngine";

const DEBUG_BOARD = true; // TEMPORARY — flip to false to silence debug logs

// Board square colors read from CSS custom properties (see
// index.css) so the board re-themes along with the rest of the
// app — each theme variant (.theme-clubhouse, .theme-slate,
// .theme-board-contrast) sets its own --board-light/--board-dark,
// and this component never needs to know which one is active.
const LIGHT_SQUARE = "var(--board-light)";
const DARK_SQUARE = "var(--board-dark)";

// Board-editor piece palette, one of each piece per color. Rendered
// as two rows (black above the board, white below — the standard
// lichess/chess.com editor layout) when showSparePieces is true.
const PALETTE_ORDER = ["K", "Q", "R", "B", "N", "P"];
const BLACK_PALETTE = PALETTE_ORDER.map((p) => `b${p}`);
const WHITE_PALETTE = PALETTE_ORDER.map((p) => `w${p}`);

// Highlight colors — kept together so the whole visual language
// of the board can be tuned from one place.
const COLORS = {
  lastMove: "rgba(255,170,0,0.35)",
  premove: "rgba(220,60,60,0.28)",
  checkFill: "rgba(220,20,20,0.25)",
  checkRing: "inset 0 0 0 4px rgba(220,20,20,0.85)",
  hover: "inset 0 0 0 3px rgba(21,177,139,0.6)",
  targetDot: "radial-gradient(rgba(0,0,0,0.18) 19%, transparent 20%)",
  targetRing:
    "radial-gradient(transparent 55%, rgba(0,0,0,0.20) 58%, rgba(0,0,0,0.20) 64%, transparent 67%)",
};

// Guarantees every <ChessBoard> instance gets a unique id, even
// if several are mounted on the same page at once. react-chessboard
// keys its internal DOM ids off this id — sharing an id between two
// boards causes them to corrupt each other's state.
let _instanceCounter = 0;

/**
 * Merge every highlight source into a single squareStyles object
 * (react-chessboard v5's `options.squareStyles`). Precedence (later
 * entries win when they conflict): annotation highlights → last
 * move → premove → check → move targets. Move targets use
 * backgroundImage so they can layer visually on top of a tinted
 * square instead of replacing it.
 */
function buildSquareStyles({
  highlights,
  lastMove,
  premove,
  checkSquare,
  moveTargets,
  hoverSquare,
}) {
  const styles = {};

  for (const h of highlights) {
    if (h?.square) {
      styles[h.square] = { ...styles[h.square], backgroundColor: h.color };
    }
  }

  if (lastMove?.from) {
    styles[lastMove.from] = {
      ...styles[lastMove.from],
      backgroundColor: COLORS.lastMove,
    };
  }
  if (lastMove?.to) {
    styles[lastMove.to] = {
      ...styles[lastMove.to],
      backgroundColor: COLORS.lastMove,
    };
  }

  if (premove?.from) {
    styles[premove.from] = {
      ...styles[premove.from],
      backgroundColor: COLORS.premove,
    };
  }
  if (premove?.to) {
    styles[premove.to] = {
      ...styles[premove.to],
      backgroundColor: COLORS.premove,
    };
  }

  if (checkSquare) {
    styles[checkSquare] = {
      ...styles[checkSquare],
      backgroundColor: styles[checkSquare]?.backgroundColor ?? COLORS.checkFill,
      boxShadow: COLORS.checkRing,
    };
  }

  for (const t of moveTargets) {
    styles[t.to] = {
      ...styles[t.to],
      backgroundImage: t.isCapture ? COLORS.targetRing : COLORS.targetDot,
      backgroundSize: "cover",
    };
  }

  if (hoverSquare) {
    styles[hoverSquare] = { ...styles[hoverSquare], boxShadow: COLORS.hover };
  }

  return styles;
}

/** One row of draggable spare pieces for setup mode. Each piece
 * needs an explicitly-sized square container — react-chessboard's
 * <SparePiece> renders itself at width:100%/height:100% of
 * whatever wraps it, unlike board squares which get their size
 * from the board's own CSS grid. */
function SpareRow({ pieces }) {
  return (
    <div className="flex gap-1 justify-center">
      {pieces.map((code) => (
        <div key={code} className="flex-1 max-w-[15%] aspect-square">
          <SparePiece pieceType={code} />
        </div>
      ))}
    </div>
  );
}

/**
 * @param {string} fen
 * @param {'white'|'black'} [orientation]
 * @param {boolean} [interactive]
 * @param {(source: string, target: string, piece: string) => boolean} [onPieceDrop]
 * @param {(piece: string, sourceSquare: string) => void} [onPieceDragBegin]
 * @param {() => void} [onPieceDragEnd]
 * @param {(square: string) => void} [onMouseOverSquare]
 * @param {() => void} [onMouseOutSquare]
 * @param {(square: string, pieceType: string|null) => void} [onSquareClick]
 *   - fires on a plain click (not drag) of any square, with the
 *     piece type if one's there; independent of `interactive` —
 *     used for click-to-select-and-annotate flows that shouldn't
 *     also enable drag-to-move
 * @param {{from: string, to: string, color?: string}[]} [arrows]
 * @param {{square: string, color: string}[]} [highlights] - annotation-style square tints
 * @param {{from: string, to: string}|null} [lastMove]
 * @param {{from: string, to: string}|null} [premove]
 * @param {string|null} [checkSquare]
 * @param {{to: string, isCapture: boolean}[]} [moveTargets] - legal destinations while dragging
 * @param {string|null} [hoverSquare]
 * @param {boolean} [showNotation]
 * @param {boolean} [showSparePieces] - setup mode: renders a piece
 *   palette above/below the board for free placement instead of
 *   play-mode legal-move dragging
 * @param {(event: {isSparePiece: boolean, pieceType: string, sourceSquare: string|null, targetSquare: string|null}) => void} [onSetupDrop]
 *   - setup-mode drop handler; fires for palette placements, free
 *     board-to-board repositioning, AND removals (targetSquare null)
 */
export default function ChessBoard({
  fen,
  orientation = "white",
  interactive = false,
  onPieceDrop,
  onPieceDragBegin,
  onPieceDragEnd,
  onMouseOverSquare,
  onMouseOutSquare,
  onSquareClick,
  arrows = [],
  highlights = [],
  lastMove = null,
  premove = null,
  checkSquare = null,
  moveTargets = [],
  hoverSquare = null,
  showNotation = true,
  showSparePieces = false,
  onSetupDrop,
}) {
  const boardId = useRef(`chessboard-${++_instanceCounter}`).current;

  const squareStyles = buildSquareStyles({
    highlights,
    lastMove,
    premove,
    checkSquare,
    moveTargets,
    hoverSquare,
  });

  // v5 arrows are { startSquare, endSquare, color } objects, not
  // [from, to, color] tuples.
  const boardArrows = arrows
    .filter((a) => a?.from && a?.to)
    .map((a) => ({
      startSquare: a.from,
      endSquare: a.to,
      color: a.color ?? "rgba(0,163,108,0.85)",
    }));

  // v5's onPieceDrop receives a single { piece, sourceSquare,
  // targetSquare } object instead of positional (source, target,
  // piece) args, and — unlike v3/v4 — it fires even when the piece
  // is dropped off any valid square (targetSquare is then null,
  // used to snap the piece back). There's also no separate
  // onPieceDragEnd in v5's options; onPieceDrop is the drag-end
  // signal, so we call the caller's onPieceDragEnd from here to
  // preserve the old two-callback contract Layer 4 already relies on.
  const handleDrop = ({ piece, sourceSquare, targetSquare }) => {
    if (DEBUG_BOARD) {
      console.log("[ChessBoard] onPieceDrop fired", {
        sourceSquare,
        targetSquare,
        piece,
      });
    }

    onPieceDragEnd?.();

    if (!targetSquare) return false; // dropped outside the board

    return onPieceDrop ? onPieceDrop(sourceSquare, targetSquare, piece?.pieceType) : false;
  };

  const handleDragBegin = ({ piece, square }) => {
    onPieceDragBegin?.(piece?.pieceType, square);
  };

  const handleMouseOverSquare = ({ square }) => {
    onMouseOverSquare?.(square);
  };

  const handleMouseOutSquare = () => {
    onMouseOutSquare?.();
  };

  // Independent of `interactive`/`showSparePieces` — a plain click
  // (not drag) is a different gesture from dragging, so this can
  // coexist with drag-to-move on the same board (used by
  // click-to-select-and-annotate flows) without fighting it.
  const handleSquareClick = ({ square, piece }) => {
    onSquareClick?.(square, piece?.pieceType ?? null);
  };

  // Setup mode: a single drop handler covers three distinct cases,
  // all distinguished by piece.isSparePiece + targetSquare:
  //  - palette → board  (isSparePiece: true,  targetSquare: square)  → place
  //  - board → board    (isSparePiece: false, targetSquare: square)  → reposition
  //  - board → nowhere  (isSparePiece: false, targetSquare: null)    → remove
  // (a palette piece dropped off the board is simply a no-op — you
  // can't "remove" a piece that was never placed).
  const handleSetupDrop = ({ piece, sourceSquare, targetSquare }) => {
    if (DEBUG_BOARD) {
      console.log("[ChessBoard] setup onPieceDrop fired", {
        sourceSquare,
        targetSquare,
        piece,
      });
    }
    if (piece?.isSparePiece && !targetSquare) return false;
    onSetupDrop?.({
      isSparePiece: !!piece?.isSparePiece,
      pieceType: piece?.pieceType,
      sourceSquare: piece?.isSparePiece ? null : sourceSquare,
      targetSquare,
    });
    return true;
  };

  const options = {
    id: boardId,
    position: fen ?? STARTING_FEN,
    boardOrientation: orientation,
    allowDragging: interactive || showSparePieces,
    onPieceDrop: showSparePieces
      ? handleSetupDrop
      : interactive
        ? handleDrop
        : undefined,
    onPieceDrag: interactive ? handleDragBegin : undefined,
    onMouseOverSquare: interactive ? handleMouseOverSquare : undefined,
    onMouseOutSquare: interactive ? handleMouseOutSquare : undefined,
    onSquareClick: onSquareClick ? handleSquareClick : undefined,
    boardStyle: {
      borderRadius: "8px",
      boxShadow: "var(--board-shadow)",
    },
    lightSquareStyle: { backgroundColor: LIGHT_SQUARE },
    darkSquareStyle: { backgroundColor: DARK_SQUARE },
    squareStyles,
    arrows: boardArrows,
    // react-chessboard v5 only exposes a duration knob (no easing
    // option — it applies `transition: transform ${ms}ms` with no
    // explicit timing function, which resolves to the CSS default
    // "ease" curve). 200ms reads as a snap; 280ms gives the ease
    // curve enough time to actually read as a slide.
    animationDurationInMs: 280,
    allowDrawingArrows: false,
    showNotation,
  };

  // The board fills 100% of this wrapper's width by default (v5 is
  // CSS-responsive — no boardWidth prop exists anymore), and each
  // square's aspect-ratio: 1/1 makes the grid's row height follow
  // the column width automatically, so no JS width measurement is
  // needed here any more.
  if (showSparePieces) {
    // Spare pieces must share the same DnD context as the board to
    // be draggable onto it, which means both need to live under one
    // <ChessboardProvider> — a standalone <Chessboard options={...}/>
    // creates its own isolated context and can't receive pieces
    // dragged from an external palette.
    return (
      <div className="w-full">
        <ChessboardProvider options={options}>
          <div className="mb-2">
            <SpareRow pieces={BLACK_PALETTE} />
          </div>
          <Chessboard />
          <div className="mt-2">
            <SpareRow pieces={WHITE_PALETTE} />
          </div>
        </ChessboardProvider>
      </div>
    );
  }

  return (
    <div className="w-full">
      <Chessboard options={options} />
    </div>
  );
}
