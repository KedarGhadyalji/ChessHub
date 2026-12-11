// ============================================================
// chessUtils.js — DEPRECATED, superseded by chessEngine.js
//
// This file used to contain hand-written FEN parsing logic
// (createChess, validateFen, applyMove, sideLabel, etc). That
// logic has been replaced entirely by the layered chessboard
// engine rebuild:
//
//   utils/chessEngine.js      — Layer 1: pure chess.js wrapper
//   hooks/useChessEngine.js   — Layer 2: React state bridge
//   components/chess/ChessBoard.jsx — Layer 3: presentation
//
// Every known consumer of this file has been migrated to import
// directly from '@utils/chessEngine'. This file now only
// re-exports the same names from there, as a safety net for
// anything that might still reference the old path.
//
// Do not add new code here — add it to chessEngine.js.
// ============================================================

export {
  STARTING_FEN,
  EMPTY_FEN,
  createEngine,
  isValidFen as validateFen,
  sideLabel,
} from "./chessEngine";
