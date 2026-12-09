// ============================================================
// useChessEngine.js
// LAYER 2 — The ONLY bridge between chessEngine.js (pure logic)
// and React's render cycle.
//
// Design principle: the engine instance lives in a ref so it is
// created exactly ONCE per component instance and never recreated
// on re-render. A `fen` string in useState mirrors the engine's
// position purely to trigger re-renders — the engine itself is
// always the source of truth.
//
// This hook is the ONLY place in the app where the engine is
// mutated. No component using this hook ever needs to import
// chess.js or chessEngine.js directly.
//
// ── Move pipeline (bulletproof, per architecture spec) ──────
//   onPieceDrop → move() → engine.move() validates
//     → success: sync FEN, record lastMove, try queued premove
//     → failure: queue as premove, return false (board snaps back)
//
// ── DEBUG LOGGING ────────────────────────────────────────────
// DEBUG_CHESS below gates temporary console logging requested
// for diagnosing the move pipeline. Flip to false (or delete the
// guarded blocks) before shipping to production.
// ============================================================

import { useRef, useState, useCallback } from "react";
import { createEngine, STARTING_FEN } from "@utils/chessEngine";

const DEBUG_CHESS = true; // TEMPORARY — flip to false to silence debug logs

const log = (...args) => {
  if (DEBUG_CHESS) console.log("[chessEngine]", ...args);
};

/**
 * @param {string} [initialFen]
 * @returns {{
 *   fen: string,
 *   turn: 'w'|'b',
 *   history: string[],
 *   error: string|null,
 *   isCheck: boolean,
 *   isCheckmate: boolean,
 *   isGameOver: boolean,
 *   canUndo: boolean,
 *   lastMove: {from: string, to: string, san: string}|null,
 *   premove: {from: string, to: string, promotion: string}|null,
 *   checkSquare: string|null,
 *   hoverSquare: string|null,
 *   move: (from: string, to: string, promotion?: string) => boolean,
 *   loadFen: (fen: string) => boolean,
 *   reset: () => void,
 *   clear: () => void,
 *   undo: () => void,
 *   clearPremove: () => void,
 *   setHoverSquare: (square: string|null) => void,
 *   getLegalTargets: (square: string) => {to: string, isCapture: boolean}[],
 *   placePiece: (square: string, pieceCode: string) => boolean,
 *   removePieceAt: (square: string) => boolean,
 *   movePieceFree: (fromSquare: string, toSquare: string) => boolean,
 * }}
 */
export default function useChessEngine(initialFen) {
  // Engine created exactly once per component instance.
  const engineRef = useRef(null);
  if (engineRef.current === null) {
    engineRef.current = createEngine(initialFen ?? STARTING_FEN);
  }

  // Mirrors engine.getFen() — updating this is what triggers re-renders.
  const [fen, setFen] = useState(() => engineRef.current.getFen());
  const [error, setError] = useState(null);

  // Chess.com-style interaction state.
  const [lastMove, setLastMove] = useState(null); // {from, to, san}
  const [premove, setPremove] = useState(null); // {from, to, promotion}
  const [hoverSquare, setHover] = useState(null);

  // Premove is also mirrored in a ref so tryExecutePremove() always
  // reads the latest value even when called synchronously right
  // after setPremove() (state updates are not immediate).
  const premoveRef = useRef(null);

  // Pull the latest FEN from the engine into React state.
  const sync = useCallback(() => {
    const newFen = engineRef.current.getFen();
    setFen(newFen);
    log("fen after sync:", newFen);
  }, []);

  /**
   * After any successful move, check whether a queued premove can
   * now be legally played. If so, execute it immediately and clear
   * the queue. This is what makes premoves "auto-fire" once the
   * position allows them.
   */
  const tryExecutePremove = useCallback(() => {
    const pm = premoveRef.current;
    if (!pm) return;

    const result = engineRef.current.move({
      from: pm.from,
      to: pm.to,
      promotion: pm.promotion ?? "q",
    });

    log("premove attempt", pm, "→", result);

    if (result.ok) {
      premoveRef.current = null;
      setPremove(null);
      setLastMove({ from: pm.from, to: pm.to, san: result.san });
      sync();
    }
    // If still illegal, leave the premove queued for the next attempt.
  }, [sync]);

  /**
   * Attempt a move. This is the single, bulletproof entry point for
   * every drag-and-drop interaction in the app.
   *
   *   1. Ask the engine to validate + apply the move.
   *   2. If legal: update fen, lastMove, clear any stale error,
   *      then see if a queued premove can now fire.
   *   3. If illegal: queue it as a premove instead of just failing,
   *      per the premove spec — return false either way so
   *      react-chessboard snaps the dragged piece back visually.
   *
   * @param {string} from
   * @param {string} to
   * @param {string} [promotion]
   * @returns {boolean} whether the move was applied immediately
   */
  const move = useCallback(
    (from, to, promotion = "q") => {
      log("onPieceDrop attempt", { from, to, promotion });

      const result = engineRef.current.move({ from, to, promotion });
      log("engine.move result", result);

      if (result.ok) {
        setError(null);
        setLastMove({ from, to, san: result.san });
        sync();
        tryExecutePremove();
        return true;
      }

      // Illegal right now — queue as a premove rather than just
      // rejecting outright, per the premove architecture spec.
      // Replaces any previously queued premove (single-slot design).
      const queued = { from, to, promotion };
      premoveRef.current = queued;
      setPremove(queued);
      log("move illegal — queued as premove", queued);
      return false;
    },
    [sync, tryExecutePremove],
  );

  const loadFen = useCallback(
    (newFen) => {
      const result = engineRef.current.loadFen(newFen);
      log("loadFen", newFen, "→", result);
      if (result.ok) {
        setError(null);
        setLastMove(null);
        premoveRef.current = null;
        setPremove(null);
        sync();
        return true;
      }
      setError(result.error ?? "Invalid FEN");
      return false;
    },
    [sync],
  );

  const reset = useCallback(() => {
    engineRef.current.reset();
    setError(null);
    setLastMove(null);
    premoveRef.current = null;
    setPremove(null);
    sync();
  }, [sync]);

  const clear = useCallback(() => {
    engineRef.current.clear();
    setError(null);
    setLastMove(null);
    premoveRef.current = null;
    setPremove(null);
    sync();
  }, [sync]);

  /**
   * Setup mode: place (or replace) a piece on a square, no legality
   * check. Clears premove/error/lastMove the same way loadFen()
   * does, since this is another "arbitrary position" mutation.
   * @param {string} square
   * @param {string} pieceCode - e.g. "wP", "bK"
   */
  const placePiece = useCallback(
    (square, pieceCode) => {
      const result = engineRef.current.placePiece(square, pieceCode);
      log("placePiece", square, pieceCode, "→", result);
      if (result.ok) {
        setError(null);
        setLastMove(null);
        premoveRef.current = null;
        setPremove(null);
        sync();
        return true;
      }
      setError(result.error ?? "Could not place piece");
      return false;
    },
    [sync],
  );

  /**
   * Setup mode: remove whatever piece sits on a square.
   * @param {string} square
   */
  const removePieceAt = useCallback(
    (square) => {
      const result = engineRef.current.removePiece(square);
      log("removePiece", square, "→", result);
      setError(null);
      setLastMove(null);
      premoveRef.current = null;
      setPremove(null);
      sync();
      return true;
    },
    [sync],
  );

  /**
   * Setup mode: drag a piece already on the board to a new square
   * with no legality check.
   * @param {string} fromSquare
   * @param {string} toSquare
   */
  const movePieceFree = useCallback(
    (fromSquare, toSquare) => {
      const result = engineRef.current.movePieceFree(fromSquare, toSquare);
      log("movePieceFree", fromSquare, toSquare, "→", result);
      setError(null);
      setLastMove(null);
      premoveRef.current = null;
      setPremove(null);
      sync();
      return true;
    },
    [sync],
  );

  const undo = useCallback(() => {
    const newFen = engineRef.current.undo();
    if (newFen) {
      setLastMove(null); // the move being undone is no longer "last"
      sync();
    }
  }, [sync]);

  const clearPremove = useCallback(() => {
    premoveRef.current = null;
    setPremove(null);
  }, []);

  const setHoverSquare = useCallback((square) => {
    setHover(square);
  }, []);

  /**
   * Legal destination squares from a given source square, with a
   * flag marking captures — used by the board to render dots
   * (quiet move) vs rings (capture) while dragging, chess.com-style.
   * Computed on demand, not cached, per the "optional optimization"
   * note in the architecture spec — premature caching here would
   * risk staleness bugs for negligible benefit at this board size.
   */
  const getLegalTargets = useCallback((square) => {
    if (!square) return [];
    return engineRef.current
      .getLegalMovesVerbose(square)
      .map((m) => ({ to: m.to, isCapture: m.isCapture }));
  }, []);

  return {
    fen,
    turn: engineRef.current.getTurn(),
    history: engineRef.current.getHistory(),
    error,
    isCheck: engineRef.current.isCheck(),
    isCheckmate: engineRef.current.isCheckmate(),
    isGameOver: engineRef.current.isGameOver(),
    canUndo: engineRef.current.getHistory().length > 0,
    lastMove,
    premove,
    checkSquare: engineRef.current.getCheckSquare(),
    hoverSquare,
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
  };
}
