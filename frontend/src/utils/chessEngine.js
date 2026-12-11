// ============================================================
// chessEngine.js
// LAYER 1 — Pure chess logic. Zero React. Zero UI.
//
// This file wraps chessRules.js — a complete, explicit, from-
// scratch chess engine (every piece's legal moves are computed
// by a plain, readable function, with full check-safety
// simulation, castling, en passant, and checkmate/stalemate/draw
// detection) — behind the exact same API this file has always
// exposed. useChessEngine.js, ChessBoard.jsx, and every feature
// component built on top of this layer require ZERO changes.
//
// WHY THE SWITCH FROM chess.js:
// Movement legality was previously delegated entirely to chess.js.
// This wrapper now delegates to chessRules.js instead — a rules
// engine where every piece's movement is explicitly defined in
// readable JS (ported and verified against real opening theory,
// pins, castling, en passant, and checkmate positions) rather than
// living inside a third-party black box. This also makes the rules
// themselves inspectable, which fits a chess-lessons platform.
//
// No FEN string is ever parsed or constructed by hand anywhere in
// THIS file — chessRules.js's fenToBoard/boardToFen own 100% of
// FEN handling, exactly as chess.js used to.
// ============================================================

import {
  STARTING_FEN,
  EMPTY_FEN,
  fenToBoard,
  boardToFen,
  resolveSAN,
  generateSAN,
  isValidFenString,
  toAlgebraic,
  fromAlgebraic,
  placePiece as placePieceOnBoard,
  removePiece as removePieceFromBoard,
  movePieceFree as movePieceFreeOnBoard,
} from "./chessRules";

export { STARTING_FEN, EMPTY_FEN };

/**
 * Create a new chess engine instance.
 * @param {string} [fen] - optional starting position; falls back
 *                          to the standard starting position if
 *                          omitted or invalid.
 * @returns {object} engine bound to one mutable Board instance
 */
export function createEngine(fen) {
  let board = safeLoad(fen ?? STARTING_FEN);
  let history = []; // simple SAN-like strings, display only
  let undoStack = []; // { fen, historyLength } snapshots, for undo()

  function safeLoad(targetFen) {
    try {
      return fenToBoard(targetFen);
    } catch {
      // Invalid FEN — fall back to the standard starting position,
      // matching the previous chess.js-backed behaviour.
      return fenToBoard(STARTING_FEN);
    }
  }

  function snapshotForUndo() {
    undoStack.push({ fen: boardToFen(board), historyLength: history.length });
  }

  return {
    // ── Reads ────────────────────────────────────────────────
    getFen: () => boardToFen(board),
    getTurn: () => board.currentTeam,
    getHistory: () => [...history],

    /** 8x8 array, rank 8 -> rank 1, matching chess.js's .board()
     * shape, for API parity even though nothing currently reads it. */
    getBoard: () => {
      const rows = [];
      for (let y = 7; y >= 0; y--) {
        const row = [];
        for (let x = 0; x < 8; x++) {
          const piece = board.pieces.find(
            (p) => p.position.x === x && p.position.y === y,
          );
          row.push(
            piece
              ? {
                  type: piece.type[0],
                  color: piece.team,
                  square: toAlgebraic(piece.position),
                }
              : null,
          );
        }
        rows.push(row);
      }
      return rows;
    },

    isCheck: () => board.checkedTeam === board.currentTeam,
    isCheckmate: () => board.winningTeam !== undefined,
    isStalemate: () => board.stalemate === true,
    isDraw: () => board.draw === true,
    isGameOver: () =>
      board.winningTeam !== undefined ||
      board.stalemate === true ||
      board.draw === true,

    /** Legal moves from a square as simple SAN-like strings. */
    getLegalMoves: (square) => {
      const piece = board.pieces.find((p) =>
        p.position.samePosition(fromAlgebraic(square)),
      );
      if (!piece) return [];
      return piece.possibleMoves.map((m) =>
        generateSAN(piece, toAlgebraic(m), {
          wasCapture: board.pieces.some((p) => p.position.samePosition(m)),
        }),
      );
    },

    /**
     * Legal moves from a square with full detail — used to render
     * chess.com-style move-target highlights (dot for a quiet move,
     * ring for a capture) while a piece is being dragged.
     * @param {string} square
     * @returns {{from: string, to: string, isCapture: boolean, san: string}[]}
     */
    getLegalMovesVerbose: (square) => {
      const piece = board.pieces.find((p) =>
        p.position.samePosition(fromAlgebraic(square)),
      );
      if (!piece) return [];
      return piece.possibleMoves.map((m) => {
        const isCapture = board.pieces.some(
          (p) => p.position.samePosition(m) && p.team !== piece.team,
        );
        return {
          from: square,
          to: toAlgebraic(m),
          isCapture,
          san: generateSAN(piece, toAlgebraic(m), { wasCapture: isCapture }),
        };
      });
    },

    /**
     * Same shape as getLegalMovesVerbose, but works for EITHER
     * color regardless of whose turn it actually is in the current
     * FEN. The board engine normally zeroes out possibleMoves for
     * the side not-to-move (see chessRules.js calculateAllMoves) —
     * correct for actually playing, but wrong for an annotation
     * tool where a teacher wants to show "here's where this piece
     * could go" for whichever piece they click, not just the side
     * whose turn it happens to be.
     *
     * Recomputes from a clone of the board with the turn
     * temporarily set to the clicked piece's color, so check-safety
     * filtering (pins, moving into check, etc.) still applies
     * correctly for that color — it just isn't gated by "is it
     * actually this color's turn."
     * @param {string} square
     * @returns {{from: string, to: string, isCapture: boolean, san: string}[]}
     */
    getLegalMovesVerboseAnyTurn: (square) => {
      const pos = fromAlgebraic(square);
      const piece = board.pieces.find((p) => p.position.samePosition(pos));
      if (!piece) return [];

      // Already the active side — possibleMoves is already correct.
      const sourceBoard =
        piece.team === board.currentTeam
          ? board
          : (() => {
              // currentTeam is a computed getter (totalTurns % 2),
              // not a settable field — incrementing totalTurns by
              // one flips its parity, which is all "pretend it's
              // the other side's turn" actually needs.
              const clone = board.clone();
              clone.totalTurns = clone.totalTurns + 1;
              clone.calculateAllMoves();
              return clone;
            })();

      const sourcePiece = sourceBoard.pieces.find((p) =>
        p.position.samePosition(pos),
      );
      if (!sourcePiece) return [];

      return sourcePiece.possibleMoves.map((m) => {
        const isCapture = sourceBoard.pieces.some(
          (p) => p.position.samePosition(m) && p.team !== sourcePiece.team,
        );
        return {
          from: square,
          to: toAlgebraic(m),
          isCapture,
          san: generateSAN(sourcePiece, toAlgebraic(m), {
            wasCapture: isCapture,
          }),
        };
      });
    },

    /**
     * Square the side-to-move's king currently sits on, but ONLY
     * when that king is in check — used to render the check-glow
     * highlight. Returns null when nobody is in check.
     * @returns {string|null}
     */
    getCheckSquare: () => {
      if (board.checkedTeam !== board.currentTeam) return null;
      const king = board.pieces.find(
        (p) => p.isKing && p.team === board.currentTeam,
      );
      return king ? toAlgebraic(king.position) : null;
    },

    // ── Mutations — all return a result object, never throw ──

    /**
     * Attempt a legal chess move. chessRules.js validates everything:
     * piece movement rules, check, pins, castling, en passant.
     * Accepts either a SAN string ('e4', 'Nf3') for typed move
     * notation, or a {from, to, promotion} object for drag-drop.
     * @param {string|{from: string, to: string, promotion?: string}} move
     * @returns {{ok: boolean, fen?: string, san?: string, from?: string, to?: string, reason?: string}}
     */
    move: (move) => {
      try {
        let piece, destination, requestedPromotion;

        if (typeof move === "string") {
          const resolved = resolveSAN(move, board);
          if (!resolved) return { ok: false, reason: "illegal" };
          ({ piece, destination, promotion: requestedPromotion } = resolved);
        } else {
          piece = board.pieces.find((p) =>
            p.position.samePosition(fromAlgebraic(move.from)),
          );
          if (!piece) return { ok: false, reason: "no piece on source square" };
          destination = fromAlgebraic(move.to);
          const isLegal = piece.possibleMoves.some((m) =>
            m.samePosition(destination),
          );
          if (!isLegal) return { ok: false, reason: "illegal" };
          requestedPromotion = move.promotion
            ? ({ q: "queen", r: "rook", b: "bishop", n: "knight" }[
                move.promotion
              ] ?? "queen")
            : null;
        }

        // Only actually promote if the pawn is really landing on the
        // back rank — never let a stray `promotion` value silently
        // change a non-promoting pawn's piece type.
        const isPromotion =
          piece.isPawn && (destination.y === 7 || destination.y === 0);
        const promotion = isPromotion ? (requestedPromotion ?? "queen") : null;

        const isEnPassant =
          piece.isPawn &&
          !board.pieces.some((p) => p.position.samePosition(destination)) &&
          Math.abs(destination.x - piece.position.x) === 1;

        snapshotForUndo();

        const destAlg = toAlgebraic(destination);
        const fromAlg = toAlgebraic(piece.position); // capture BEFORE playMove mutates it
        const wasCastleKingside =
          piece.isKing && destination.x - piece.position.x > 2;
        const wasCastleQueenside =
          piece.isKing && piece.position.x - destination.x > 2;
        const { wasCapture } = board.playMove(piece, destination, {
          enPassant: isEnPassant,
          promotion,
        });

        const san = generateSAN(piece, destAlg, {
          wasCapture,
          wasCastleKingside,
          wasCastleQueenside,
        });
        history.push(san);

        return { ok: true, fen: boardToFen(board), san, from: fromAlg, to: destAlg };
      } catch (err) {
        return { ok: false, reason: err?.message ?? "illegal" };
      }
    },

    /**
     * Replace the entire position with a new FEN.
     * Bypasses move legality — used for loading arbitrary study
     * positions that aren't reachable through normal play.
     * @param {string} newFen
     * @returns {{ok: boolean, fen?: string, error?: string}}
     */
    loadFen: (newFen) => {
      try {
        const next = fenToBoard(newFen);
        snapshotForUndo();
        board = next;
        history = [];
        return { ok: true, fen: boardToFen(board) };
      } catch (err) {
        return { ok: false, error: err?.message ?? "Invalid FEN" };
      }
    },

    /** Reset to the standard starting position. */
    reset: () => {
      snapshotForUndo();
      board = fenToBoard(STARTING_FEN);
      history = [];
      return boardToFen(board);
    },

    /** Remove every piece from the board. */
    clear: () => {
      snapshotForUndo();
      board = fenToBoard(EMPTY_FEN);
      history = [];
      return boardToFen(board);
    },

    /**
     * Setup mode: place (or replace) a single piece on a square,
     * bypassing move legality entirely. Used by the board editor's
     * piece palette so a creator can clear the board and place back
     * only the pieces a study position needs.
     * @param {string} square
     * @param {string} pieceCode - e.g. "wP", "bK"
     * @returns {{ok: boolean, fen?: string, error?: string}}
     */
    placePiece: (square, pieceCode) => {
      try {
        snapshotForUndo();
        board = placePieceOnBoard(board, square, pieceCode);
        history = [];
        return { ok: true, fen: boardToFen(board) };
      } catch (err) {
        return { ok: false, error: err?.message ?? "Could not place piece" };
      }
    },

    /**
     * Setup mode: remove whatever piece (if any) sits on a square.
     * @param {string} square
     * @returns {{ok: boolean, fen?: string}}
     */
    removePiece: (square) => {
      snapshotForUndo();
      board = removePieceFromBoard(board, square);
      history = [];
      return { ok: true, fen: boardToFen(board) };
    },

    /**
     * Setup mode: reposition a piece already on the board with no
     * legality check — used when dragging a piece to a new square
     * while the editor is in setup mode rather than play mode.
     * @param {string} fromSquare
     * @param {string} toSquare
     * @returns {{ok: boolean, fen?: string}}
     */
    movePieceFree: (fromSquare, toSquare) => {
      snapshotForUndo();
      board = movePieceFreeOnBoard(board, fromSquare, toSquare);
      history = [];
      return { ok: true, fen: boardToFen(board) };
    },

    /** Undo the last mutation, if any. Returns new FEN or null. */
    undo: () => {
      const snapshot = undoStack.pop();
      if (!snapshot) return null;
      board = fenToBoard(snapshot.fen);
      history = history.slice(0, snapshot.historyLength);
      return boardToFen(board);
    },
  };
}

/**
 * Validate a FEN string without creating a lingering instance.
 * Safe to call as often as needed (e.g. on every keystroke).
 * @param {string} fen
 * @returns {{valid: boolean, error?: string}}
 */
export function isValidFen(fen) {
  if (!fen || typeof fen !== "string") {
    return { valid: false, error: "FEN is required" };
  }
  return isValidFenString(fen);
}

/**
 * Human-readable side-to-move label, derived correctly via the
 * rules engine (never by manually splitting the FEN string).
 * @param {string} fen
 * @returns {'White'|'Black'}
 */
export function sideLabel(fen) {
  const engine = createEngine(fen);
  return engine.getTurn() === "w" ? "White" : "Black";
}
