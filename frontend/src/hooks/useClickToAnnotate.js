// ============================================================
// useClickToAnnotate.js
// Click-to-select-and-annotate interaction: click a piece to see
// its legal destinations highlighted (any side, regardless of
// whose turn it technically is in the FEN — this is a teaching
// visualization, not gameplay), then click one of those
// highlighted squares to add an arrow annotation from the piece's
// square to the clicked square. Click the same square again, or
// click anywhere that isn't a highlighted target, to deselect.
//
// Deliberately doesn't move any piece — annotation is about
// showing possibilities on top of a position, not changing it.
//
// Reusable: AnnotationBlockEditor uses this directly on its
// preview board; anywhere else that wants "click piece → click
// target → get an arrow" can use it the same way.
// ============================================================

import { useState, useEffect, useCallback } from "react";
import { createEngine } from "@utils/chessEngine";

/**
 * @param {string} fen - position to compute legal moves against
 * @param {(arrow: {from: string, to: string}) => void} onAddArrow
 * @returns {{
 *   selectedSquare: string|null,
 *   moveTargets: {to: string, isCapture: boolean}[],
 *   handleSquareClick: (square: string, pieceType: string|null) => void,
 *   clearSelection: () => void,
 * }}
 */
export default function useClickToAnnotate(fen, onAddArrow) {
  const [selectedSquare, setSelectedSquare] = useState(null);
  const [moveTargets, setMoveTargets] = useState([]);

  // The position changing out from under an in-progress selection
  // (e.g. switching steps, loading a new FEN) would leave stale
  // targets pointing at a position that no longer exists — clear on
  // every fen change.
  useEffect(() => {
    setSelectedSquare(null);
    setMoveTargets([]);
  }, [fen]);

  const clearSelection = useCallback(() => {
    setSelectedSquare(null);
    setMoveTargets([]);
  }, []);

  const handleSquareClick = useCallback(
    (square, pieceType) => {
      // Clicked a highlighted legal target while something's
      // selected → confirm: add the arrow, then deselect.
      if (selectedSquare && moveTargets.some((t) => t.to === square)) {
        onAddArrow?.({ from: selectedSquare, to: square });
        clearSelection();
        return;
      }

      // Clicked the currently-selected square again → toggle off.
      if (selectedSquare === square) {
        clearSelection();
        return;
      }

      // Clicked a piece (any color, any turn) → select it and show
      // its legal destinations.
      if (pieceType) {
        const engine = createEngine(fen);
        const targets = engine.getLegalMovesVerboseAnyTurn(square);
        setSelectedSquare(square);
        setMoveTargets(targets);
        return;
      }

      // Clicked an empty, non-target square → deselect.
      clearSelection();
    },
    [selectedSquare, moveTargets, fen, onAddArrow, clearSelection],
  );

  return { selectedSquare, moveTargets, handleSquareClick, clearSelection };
}
