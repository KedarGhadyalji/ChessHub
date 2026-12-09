// ============================================================
// useChessboard.js — DEPRECATED, superseded by useChessEngine.js
//
// This hook predates the chessboard engine rebuild and had no
// active consumers anywhere in the app (verified by grep before
// removal). It used the old, unreliable `new Chess(fen)`
// constructor pattern that caused the original drag-and-drop bugs.
//
// Do not use this file. Use `@hooks/useChessEngine` instead,
// paired with `@components/chess/ChessBoard` for rendering.
// Kept only as a safety net in case something still imports it —
// it now delegates to the real engine so it can't silently break.
// ============================================================

import useChessEngine from "./useChessEngine";

/** @deprecated use useChessEngine + ChessBoard instead */
export default function useChessboard(initialFen) {
  console.warn(
    "[deprecated] useChessboard() is unused scaffolding — " +
      "use useChessEngine() + <ChessBoard> instead.",
  );
  return useChessEngine(initialFen);
}
