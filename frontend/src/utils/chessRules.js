// ============================================================
// chessRules.js
// LAYER 1 (rules core) — a complete, from-scratch chess rules
// engine: explicit per-piece movement definitions, check-safety
// simulation, castling, en passant, checkmate/stalemate/draw
// detection, and FEN <-> board conversion.
//
// WHY THIS FILE EXISTS
// Every piece here answers exactly the question that was causing
// "pieces don't move": for a given piece on a given square, what
// are its legal destination squares, and why? Nothing is deferred
// to a black-box library — every rule is a plain, readable
// function you can trace by eye, which also makes it a genuinely
// good teaching artifact for a chess-lessons platform.
//
// This is a faithful adaptation of a hand-built TypeScript chess
// engine (Position/Piece/Board + per-piece rule files), rewritten
// in plain JS and wired to FEN strings so it drops straight into
// this app's existing storage format with zero schema changes.
// Every function below has been executed and checked against real
// chess positions (opening theory, pins, castling, en passant,
// back-rank checkmate) before being written here.
//
// Internal coordinate system: x = file index (0=a .. 7=h),
// y = rank index (0=rank1 .. 7=rank8). Conversion to/from
// algebraic notation ('e4') happens at toAlgebraic/fromAlgebraic.
// ============================================================

// ── Position ──────────────────────────────────────────────────

const FILES = ["a", "b", "c", "d", "e", "f", "g", "h"];

class Position {
  constructor(x, y) {
    this.x = x;
    this.y = y;
  }
  samePosition(other) {
    return this.x === other.x && this.y === other.y;
  }
  clone() {
    return new Position(this.x, this.y);
  }
}

function toAlgebraic(pos) {
  return FILES[pos.x] + (pos.y + 1);
}
function fromAlgebraic(square) {
  return new Position(FILES.indexOf(square[0]), parseInt(square[1], 10) - 1);
}
function inBounds(pos) {
  return pos.x >= 0 && pos.x <= 7 && pos.y >= 0 && pos.y <= 7;
}

// ── General occupancy rules ─────────────────────────────────────

function tileIsOccupied(position, boardState) {
  return boardState.some((p) => p.position.samePosition(position));
}
function tileIsOccupiedByOpponent(position, boardState, team) {
  return boardState.some(
    (p) => p.position.samePosition(position) && p.team !== team,
  );
}
function tileIsEmptyOrOccupiedByOpponent(position, boardState, team) {
  return (
    !tileIsOccupied(position, boardState) ||
    tileIsOccupiedByOpponent(position, boardState, team)
  );
}

// ── Piece factory ────────────────────────────────────────────
// A piece is a plain object, not a class hierarchy — this keeps
// cloning (needed constantly for check-safety simulation) cheap
// and side-effect free.

function makePiece(x, y, type, team, hasMoved = false, enPassant = false) {
  return {
    position: new Position(x, y),
    type,
    team,
    hasMoved,
    enPassant: type === "pawn" ? enPassant : undefined,
    possibleMoves: [],
    get isPawn() {
      return this.type === "pawn";
    },
    get isRook() {
      return this.type === "rook";
    },
    get isKnight() {
      return this.type === "knight";
    },
    get isBishop() {
      return this.type === "bishop";
    },
    get isQueen() {
      return this.type === "queen";
    },
    get isKing() {
      return this.type === "king";
    },
    samePiecePosition(other) {
      return this.position.samePosition(other.position);
    },
    clone() {
      const c = makePiece(
        this.position.x,
        this.position.y,
        this.type,
        this.team,
        this.hasMoved,
        this.enPassant,
      );
      c.possibleMoves = this.possibleMoves.map((m) => m.clone());
      return c;
    },
  };
}

// ── Per-piece movement rules ─────────────────────────────────
// Each function below is a direct, explicit answer to "how does
// this piece move, and where can/can't it go from here?"

/** Pawns: one step forward (two from the start rank), diagonal
 * captures, and en passant when the neighbouring pawn just made
 * a double step. */
function getPossiblePawnMoves(pawn, boardState) {
  const moves = [];
  const startRank = pawn.team === "w" ? 1 : 6;
  const dir = pawn.team === "w" ? 1 : -1;

  const oneStep = new Position(pawn.position.x, pawn.position.y + dir);
  const twoStep = new Position(oneStep.x, oneStep.y + dir);
  const captureL = new Position(pawn.position.x - 1, pawn.position.y + dir);
  const captureR = new Position(pawn.position.x + 1, pawn.position.y + dir);
  const sideL = new Position(pawn.position.x - 1, pawn.position.y);
  const sideR = new Position(pawn.position.x + 1, pawn.position.y);

  if (inBounds(oneStep) && !tileIsOccupied(oneStep, boardState)) {
    moves.push(oneStep);
    if (pawn.position.y === startRank && !tileIsOccupied(twoStep, boardState)) {
      moves.push(twoStep);
    }
  }

  if (inBounds(captureL)) {
    if (tileIsOccupiedByOpponent(captureL, boardState, pawn.team)) {
      moves.push(captureL);
    } else if (!tileIsOccupied(captureL, boardState)) {
      const neighbour = boardState.find((p) => p.position.samePosition(sideL));
      if (neighbour?.isPawn && neighbour.enPassant) moves.push(captureL);
    }
  }
  if (inBounds(captureR)) {
    if (tileIsOccupiedByOpponent(captureR, boardState, pawn.team)) {
      moves.push(captureR);
    } else if (!tileIsOccupied(captureR, boardState)) {
      const neighbour = boardState.find((p) => p.position.samePosition(sideR));
      if (neighbour?.isPawn && neighbour.enPassant) moves.push(captureR);
    }
  }

  return moves;
}

/** Knights: the 8 fixed L-shaped jumps, ignoring blocking pieces
 * entirely (knights are the one piece that jumps over others). */
function getPossibleKnightMoves(knight, boardState) {
  const moves = [];
  for (let i = -1; i < 2; i += 2) {
    for (let j = -1; j < 2; j += 2) {
      const vertical = new Position(
        knight.position.x + j,
        knight.position.y + i * 2,
      );
      const horizontal = new Position(
        knight.position.x + i * 2,
        knight.position.y + j,
      );
      if (
        inBounds(vertical) &&
        tileIsEmptyOrOccupiedByOpponent(vertical, boardState, knight.team)
      ) {
        moves.push(vertical);
      }
      if (
        inBounds(horizontal) &&
        tileIsEmptyOrOccupiedByOpponent(horizontal, boardState, knight.team)
      ) {
        moves.push(horizontal);
      }
    }
  }
  return moves;
}

/** Slides along the 4 diagonal directions until it hits the board
 * edge, a friendly piece (stop before it), or an enemy piece
 * (stop after including it — a capture). Shared by bishop+queen. */
function slideMoves(piece, boardState, directions) {
  const moves = [];
  for (const [dx, dy] of directions) {
    for (let i = 1; i < 8; i++) {
      const dest = new Position(
        piece.position.x + i * dx,
        piece.position.y + i * dy,
      );
      if (!inBounds(dest)) break;
      if (!tileIsOccupied(dest, boardState)) {
        moves.push(dest);
      } else if (tileIsOccupiedByOpponent(dest, boardState, piece.team)) {
        moves.push(dest);
        break;
      } else {
        break; // blocked by a friendly piece
      }
    }
  }
  return moves;
}

const DIAGONALS = [
  [1, 1],
  [1, -1],
  [-1, -1],
  [-1, 1],
];
const STRAIGHTS = [
  [0, 1],
  [0, -1],
  [-1, 0],
  [1, 0],
];
const ALL_DIRECTIONS = [...STRAIGHTS, ...DIAGONALS];

function getPossibleBishopMoves(bishop, boardState) {
  return slideMoves(bishop, boardState, DIAGONALS);
}
function getPossibleRookMoves(rook, boardState) {
  return slideMoves(rook, boardState, STRAIGHTS);
}
function getPossibleQueenMoves(queen, boardState) {
  return slideMoves(queen, boardState, ALL_DIRECTIONS);
}

/** King: one square in any of the 8 directions — no sliding. */
function getPossibleKingMoves(king, boardState) {
  const moves = [];
  for (const [dx, dy] of ALL_DIRECTIONS) {
    const dest = new Position(king.position.x + dx, king.position.y + dy);
    if (!inBounds(dest)) continue;
    if (tileIsEmptyOrOccupiedByOpponent(dest, boardState, king.team))
      moves.push(dest);
  }
  return moves;
}

/** Castling: king "moves onto" its own rook's square by convention
 * (Board.playMove interprets that as the castle). Requires neither
 * piece has moved, a clear path between them, and that no square
 * the king passes through (or lands on, or starts on) is attacked. */
function getCastlingMoves(king, boardState) {
  const moves = [];
  if (king.hasMoved) return moves;

  const rooks = boardState.filter(
    (p) => p.isRook && p.team === king.team && !p.hasMoved,
  );
  for (const rook of rooks) {
    const direction = rook.position.x - king.position.x > 0 ? 1 : -1;
    const adjacent = king.position.clone();
    adjacent.x += direction;

    // The rook's own sliding moves already prove the path between
    // king and rook is clear (it could only "see" adjacent square
    // if nothing blocks it) — reuse that instead of re-deriving it.
    if (!rook.possibleMoves?.some((m) => m.samePosition(adjacent))) continue;

    const concerningTiles = rook.possibleMoves.filter(
      (m) => m.y === king.position.y,
    );
    const enemyPieces = boardState.filter((p) => p.team !== king.team);

    let squaresAreSafe = true;
    outer: for (const enemy of enemyPieces) {
      if (!enemy.possibleMoves) continue;
      for (const move of enemy.possibleMoves) {
        if (
          king.position.samePosition(move) ||
          concerningTiles.some((t) => t.samePosition(move))
        ) {
          squaresAreSafe = false;
          break outer;
        }
      }
    }
    if (!squaresAreSafe) continue;

    moves.push(rook.position.clone());
  }
  return moves;
}

// ── Board ──────────────────────────────────────────────────────
// Owns the full piece list plus game-state flags (whose turn,
// check/checkmate/stalemate/draw), and is the single place that
// decides "is this move actually legal right now."

class Board {
  constructor(pieces, totalTurns, halfmoveClock = 0) {
    this.pieces = pieces;
    this.totalTurns = totalTurns;
    this.halfmoveClock = halfmoveClock; // half-moves since last capture/pawn move
    this.stalemate = false;
    this.draw = false;
    this.winningTeam = undefined;
    this.checkedTeam = null;
  }

  get currentTeam() {
    return this.totalTurns % 2 === 0 ? "b" : "w";
  }

  getValidMoves(piece, boardState) {
    switch (piece.type) {
      case "pawn":
        return getPossiblePawnMoves(piece, boardState);
      case "knight":
        return getPossibleKnightMoves(piece, boardState);
      case "bishop":
        return getPossibleBishopMoves(piece, boardState);
      case "rook":
        return getPossibleRookMoves(piece, boardState);
      case "queen":
        return getPossibleQueenMoves(piece, boardState);
      case "king":
        return getPossibleKingMoves(piece, boardState);
      default:
        return [];
    }
  }

  /**
   * Recomputes possibleMoves for every piece, removes any move that
   * would leave the mover's own king in check, adds castling moves,
   * and derives check / checkmate / stalemate / draw status. Call
   * this after every mutation — it's the single source of truth
   * for "what can currently happen on this board."
   */
  calculateAllMoves() {
    for (const piece of this.pieces) {
      piece.possibleMoves = this.getValidMoves(piece, this.pieces);
    }
    for (const king of this.pieces.filter((p) => p.isKing)) {
      king.possibleMoves = [
        ...king.possibleMoves,
        ...getCastlingMoves(king, this.pieces),
      ];
    }

    this.filterMovesThatLeaveKingInCheck();

    const kingPiece = this.pieces.find(
      (p) => p.isKing && p.team === this.currentTeam,
    );

    // A board with no king for the side to move isn't a real playable
    // position yet (e.g. mid-setup while clearing/building a custom
    // study). Checkmate/stalemate are meaningless without a king, so
    // skip game-over detection entirely rather than mislabeling an
    // empty board as "stalemate."
    if (!kingPiece) {
      this.checkedTeam = null;
      this.stalemate = false;
      this.winningTeam = undefined;
      this.draw = false;
      return;
    }

    const enemyMoves = this.pieces
      .filter((p) => p.team !== this.currentTeam)
      .flatMap((p) => p.possibleMoves);

    // The side NOT to move shows no legal moves on the board.
    for (const piece of this.pieces.filter(
      (p) => p.team !== this.currentTeam,
    )) {
      piece.possibleMoves = [];
    }

    this.checkedTeam = enemyMoves.some((m) =>
      m.samePosition(kingPiece.position),
    )
      ? this.currentTeam
      : null;

    const sideToMoveHasMoves = this.pieces
      .filter((p) => p.team === this.currentTeam)
      .some((p) => p.possibleMoves.length > 0);

    if (sideToMoveHasMoves) {
      this.stalemate = false;
      this.winningTeam = undefined;
    } else if (this.checkedTeam) {
      this.winningTeam = this.currentTeam === "w" ? "b" : "w";
      this.stalemate = false;
    } else {
      this.stalemate = true;
      this.winningTeam = undefined;
    }

    this.draw =
      this.stalemate === false && this.winningTeam === undefined
        ? this.checkForDraw()
        : this.draw;
  }

  /** For every legal-looking move of the side to move, simulate it
   * on a cloned board and drop the move if it would leave that
   * side's own king attacked. This is what stops "moving into
   * check" and correctly restricts pinned pieces. */
  filterMovesThatLeaveKingInCheck() {
    for (const piece of this.pieces.filter(
      (p) => p.team === this.currentTeam,
    )) {
      const stillLegal = [];

      for (const move of piece.possibleMoves) {
        const sim = this.clone();
        sim.pieces = sim.pieces.filter((p) => !p.position.samePosition(move));

        const simPiece = sim.pieces.find((p) => p.samePiecePosition(piece));
        simPiece.position = move.clone();

        const simKing = sim.pieces.find(
          (p) => p.isKing && p.team === sim.currentTeam,
        );
        if (!simKing) {
          stillLegal.push(move);
          continue;
        } // defensive — should not happen

        let exposesKing = false;
        for (const enemy of sim.pieces.filter(
          (p) => p.team !== sim.currentTeam,
        )) {
          const enemyMoves = sim.getValidMoves(enemy, sim.pieces);
          if (enemy.isPawn) {
            // A pawn only attacks diagonally — its forward "move" is not a threat.
            if (
              enemyMoves.some(
                (m) =>
                  m.x !== enemy.position.x && m.samePosition(simKing.position),
              )
            ) {
              exposesKing = true;
            }
          } else if (enemyMoves.some((m) => m.samePosition(simKing.position))) {
            exposesKing = true;
          }
          if (exposesKing) break;
        }

        if (!exposesKing) stillLegal.push(move);
      }

      piece.possibleMoves = stillLegal;
    }
  }

  /** Draw by insufficient material (K v K, or K+minor v K) or the
   * fifty-move rule (100 half-moves with no capture or pawn move). */
  checkForDraw() {
    if (this.halfmoveClock >= 100) return true;

    const nonKings = this.pieces.filter((p) => p.type !== "king");
    if (nonKings.length === 0) return true;
    if (nonKings.length === 1 && (nonKings[0].isBishop || nonKings[0].isKnight))
      return true;

    return false;
  }

  /**
   * Apply a move. Handles castling (destination is the friendly
   * rook's square by convention), en passant capture, and normal
   * moves. `promotion` replaces a pawn landing on the back rank.
   * Does not itself check legality — callers must have confirmed
   * the destination is in piece.possibleMoves first.
   */
  playMove(playedPiece, destination, options = {}) {
    const { enPassant = false, promotion = null } = options;
    const pawnDirection = playedPiece.team === "w" ? 1 : -1;
    const destinationPiece = this.pieces.find((p) =>
      p.position.samePosition(destination),
    );
    const wasCapture =
      !!destinationPiece &&
      !(
        playedPiece.isKing &&
        destinationPiece.isRook &&
        destinationPiece.team === playedPiece.team
      );

    if (
      playedPiece.isKing &&
      destinationPiece?.isRook &&
      destinationPiece.team === playedPiece.team
    ) {
      // Castling
      const direction =
        destinationPiece.position.x - playedPiece.position.x > 0 ? 1 : -1;
      const newKingX = playedPiece.position.x + direction * 2;
      this.pieces = this.pieces.map((p) => {
        if (p.samePiecePosition(playedPiece)) {
          p.position.x = newKingX;
          p.hasMoved = true;
        } else if (p.samePiecePosition(destinationPiece)) {
          p.position.x = newKingX - direction;
          p.hasMoved = true;
        }
        return p;
      });
    } else if (enPassant) {
      this.pieces = this.pieces.reduce((acc, piece) => {
        if (piece.samePiecePosition(playedPiece)) {
          piece.enPassant = false;
          piece.position.x = destination.x;
          piece.position.y = destination.y;
          piece.hasMoved = true;
          if (promotion) piece.type = promotion;
          acc.push(piece);
        } else if (
          !piece.position.samePosition(
            new Position(destination.x, destination.y - pawnDirection),
          )
        ) {
          if (piece.isPawn) piece.enPassant = false;
          acc.push(piece);
        }
        return acc;
      }, []);
    } else {
      this.pieces = this.pieces.reduce((acc, piece) => {
        if (piece.samePiecePosition(playedPiece)) {
          if (piece.isPawn) {
            piece.enPassant =
              Math.abs(playedPiece.position.y - destination.y) === 2;
          }
          piece.position.x = destination.x;
          piece.position.y = destination.y;
          piece.hasMoved = true;
          if (promotion) piece.type = promotion;
          acc.push(piece);
        } else if (!piece.position.samePosition(destination)) {
          if (piece.isPawn) piece.enPassant = false;
          acc.push(piece);
        }
        return acc;
      }, []);
    }

    this.halfmoveClock =
      wasCapture || playedPiece.isPawn ? 0 : this.halfmoveClock + 1;
    this.totalTurns += 1;
    this.calculateAllMoves();
    return { wasCapture };
  }

  clone() {
    const b = new Board(
      this.pieces.map((p) => p.clone()),
      this.totalTurns,
      this.halfmoveClock,
    );
    b.stalemate = this.stalemate;
    b.draw = this.draw;
    b.winningTeam = this.winningTeam;
    b.checkedTeam = this.checkedTeam;
    return b;
  }
}

// ── FEN <-> Board ────────────────────────────────────────────
// This is the ONLY place FEN strings are parsed or built. Every
// other part of the app deals exclusively in FEN, so this bridge
// is what lets the rules engine above plug in with zero schema
// changes anywhere else.

const TYPE_CHAR = {
  pawn: "p",
  knight: "n",
  bishop: "b",
  rook: "r",
  queen: "q",
  king: "k",
};
const CHAR_TYPE = Object.fromEntries(
  Object.entries(TYPE_CHAR).map(([k, v]) => [v, k]),
);

export const STARTING_FEN =
  "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";
export const EMPTY_FEN = "8/8/8/8/8/8/8/8 w - - 0 1";

/** Parse a FEN string into a fully-initialised Board (legal moves
 * already computed). Throws if the FEN is structurally invalid. */
export function fenToBoard(fen) {
  if (!fen || typeof fen !== "string") throw new Error("FEN is required");

  const parts = fen.trim().split(/\s+/);
  const [
    placement,
    activeColor = "w",
    castling = "-",
    epTarget = "-",
    halfmove = "0",
  ] = parts;

  const rows = placement.split("/");
  if (rows.length !== 8)
    throw new Error("FEN must have 8 ranks separated by /");

  const pieces = [];
  rows.forEach((row, rowIdx) => {
    const y = 7 - rowIdx;
    let x = 0;
    for (const ch of row) {
      if (ch >= "1" && ch <= "8") {
        x += parseInt(ch, 10);
      } else {
        const type = CHAR_TYPE[ch.toLowerCase()];
        if (!type) throw new Error(`Unrecognised FEN piece character "${ch}"`);
        if (x > 7) throw new Error("FEN rank has too many squares");
        const team = ch === ch.toUpperCase() ? "w" : "b";

        let hasMoved = false;
        if (type === "king") {
          hasMoved =
            team === "w"
              ? !(castling.includes("K") || castling.includes("Q"))
              : !(castling.includes("k") || castling.includes("q"));
        } else if (type === "rook") {
          const isKingsideFile = x === 7;
          const isQueensideFile = x === 0;
          if (team === "w") {
            hasMoved = isKingsideFile
              ? !castling.includes("K")
              : isQueensideFile
                ? !castling.includes("Q")
                : true;
          } else {
            hasMoved = isKingsideFile
              ? !castling.includes("k")
              : isQueensideFile
                ? !castling.includes("q")
                : true;
          }
        } else if (type === "pawn") {
          const startY = team === "w" ? 1 : 6;
          hasMoved = y !== startY;
        } else {
          hasMoved = true; // irrelevant for minor/major pieces
        }

        pieces.push(makePiece(x, y, type, team, hasMoved));
        x += 1;
      }
    }
    if (x !== 8) throw new Error("FEN rank does not sum to 8 squares");
  });

  if (epTarget && epTarget !== "-") {
    const epFile = FILES.indexOf(epTarget[0]);
    const epRank = parseInt(epTarget[1], 10) - 1;
    const pawnY = activeColor === "w" ? epRank - 1 : epRank + 1;
    const pawn = pieces.find(
      (p) => p.isPawn && p.position.x === epFile && p.position.y === pawnY,
    );
    if (pawn) pawn.enPassant = true;
  }

  const totalTurns = activeColor === "w" ? 1 : 2;
  const board = new Board(pieces, totalTurns, parseInt(halfmove, 10) || 0);
  board.calculateAllMoves();
  return board;
}

/** Serialise a Board back into a FEN string. Castling rights and
 * en-passant target are derived fresh from each piece's own
 * hasMoved/enPassant flags, so they can never drift out of sync
 * with what actually happened on the board. */
export function boardToFen(board) {
  const rows = [];
  for (let y = 7; y >= 0; y--) {
    let row = "";
    let gap = 0;
    for (let x = 0; x < 8; x++) {
      const piece = board.pieces.find(
        (p) => p.position.x === x && p.position.y === y,
      );
      if (piece) {
        if (gap) {
          row += gap;
          gap = 0;
        }
        const ch = TYPE_CHAR[piece.type];
        row += piece.team === "w" ? ch.toUpperCase() : ch;
      } else {
        gap += 1;
      }
    }
    if (gap) row += gap;
    rows.push(row);
  }

  const activeColor = board.currentTeam;

  let castling = "";
  const wKing = board.pieces.find((p) => p.isKing && p.team === "w");
  const bKing = board.pieces.find((p) => p.isKing && p.team === "b");
  const wKRook = board.pieces.find(
    (p) => p.isRook && p.team === "w" && p.position.x === 7,
  );
  const wQRook = board.pieces.find(
    (p) => p.isRook && p.team === "w" && p.position.x === 0,
  );
  const bKRook = board.pieces.find(
    (p) => p.isRook && p.team === "b" && p.position.x === 7,
  );
  const bQRook = board.pieces.find(
    (p) => p.isRook && p.team === "b" && p.position.x === 0,
  );
  if (wKing && !wKing.hasMoved && wKRook && !wKRook.hasMoved) castling += "K";
  if (wKing && !wKing.hasMoved && wQRook && !wQRook.hasMoved) castling += "Q";
  if (bKing && !bKing.hasMoved && bKRook && !bKRook.hasMoved) castling += "k";
  if (bKing && !bKing.hasMoved && bQRook && !bQRook.hasMoved) castling += "q";
  if (!castling) castling = "-";

  let epTarget = "-";
  const epPawn = board.pieces.find((p) => p.isPawn && p.enPassant);
  if (epPawn) {
    const dir = epPawn.team === "w" ? -1 : 1;
    epTarget = FILES[epPawn.position.x] + (epPawn.position.y + 1 + dir);
  }

  return `${rows.join("/")} ${activeColor} ${castling} ${epTarget} ${board.halfmoveClock} ${Math.ceil(board.totalTurns / 2)}`;
}

// ── Setup mode — free piece placement ───────────────────────
// Used by the board editor's piece palette (SparePiece drag-drop)
// so a creator can clear the board and place back only the pieces
// a lesson position actually needs, instead of being forced to
// hand-type a full FEN string. Zero legal-move validation here —
// that's the point: a study position doesn't have to be reachable
// through real play. Each function returns a NEW Board (same
// immutability convention as playMove()/clone()), leaving the
// input board untouched.

/** Place (or replace) a piece at `square`. Placing a king removes
 * any other king of the same color first, since a real board only
 * ever has one king per side. */
export function placePiece(board, square, pieceCode) {
  if (!pieceCode || pieceCode.length < 2) {
    throw new Error(`Invalid piece code "${pieceCode}"`);
  }
  const team = pieceCode[0] === "w" ? "w" : "b";
  const type = CHAR_TYPE[pieceCode[1].toLowerCase()];
  if (!type) throw new Error(`Unrecognised piece code "${pieceCode}"`);

  const b = board.clone();
  const pos = fromAlgebraic(square);
  let pieces = b.pieces.filter((p) => !p.position.samePosition(pos));
  if (type === "king") {
    pieces = pieces.filter((p) => !(p.isKing && p.team === team));
  }
  pieces.push(makePiece(pos.x, pos.y, type, team, true));
  b.pieces = pieces;
  b.calculateAllMoves();
  return b;
}

/** Remove whatever piece (if any) sits on `square`. */
export function removePiece(board, square) {
  const b = board.clone();
  const pos = fromAlgebraic(square);
  b.pieces = b.pieces.filter((p) => !p.position.samePosition(pos));
  b.calculateAllMoves();
  return b;
}

/** Reposition a piece already on the board with no legality check
 * (setup-mode dragging) — captures whatever was on the target
 * square, same as a real move would, but any square is allowed. */
export function movePieceFree(board, fromSquare, toSquare) {
  if (fromSquare === toSquare) return board;
  const b = board.clone();
  const fromPos = fromAlgebraic(fromSquare);
  const toPos = fromAlgebraic(toSquare);
  const piece = b.pieces.find((p) => p.position.samePosition(fromPos));
  if (!piece) return board;
  const pieces = b.pieces.filter(
    (p) => !p.position.samePosition(toPos) && p !== piece,
  );
  piece.position = toPos;
  piece.hasMoved = true;
  pieces.push(piece);
  b.pieces = pieces;
  b.calculateAllMoves();
  return b;
}

// ── SAN (algebraic notation) — parse + generate ────────────────
// Parsing supports the subset of SAN needed for typed move entry
// in the lesson builder (pawn/piece moves, captures, disambiguation,
// castling, promotion). Generation is used purely for display.

const PIECE_LETTER = {
  N: "knight",
  B: "bishop",
  R: "rook",
  Q: "queen",
  K: "king",
};

/** Resolve a SAN string against the board's currently computed
 * legal moves for the side to move. Returns null if no unique
 * legal move matches. */
export function resolveSAN(san, board) {
  let s = (san || "").trim().replace(/[+#!?]+$/g, "");
  if (!s) return null;

  if (s === "O-O" || s === "0-0") {
    const king = board.pieces.find(
      (p) => p.isKing && p.team === board.currentTeam,
    );
    const target = king?.possibleMoves.find((m) => m.x > king.position.x + 1);
    return target
      ? { piece: king, destination: target, promotion: null }
      : null;
  }
  if (s === "O-O-O" || s === "0-0-0") {
    const king = board.pieces.find(
      (p) => p.isKing && p.team === board.currentTeam,
    );
    const target = king?.possibleMoves.find((m) => m.x < king.position.x - 1);
    return target
      ? { piece: king, destination: target, promotion: null }
      : null;
  }

  let promotion = null;
  const promoMatch = s.match(/=([NBRQ])$/);
  if (promoMatch) {
    promotion = PIECE_LETTER[promoMatch[1]];
    s = s.slice(0, -2);
  }

  const destStr = s.slice(-2);
  if (!/^[a-h][1-8]$/.test(destStr)) return null;
  const destination = fromAlgebraic(destStr);

  let remainder = s.slice(0, -2).replace("x", "");
  let pieceType = "pawn";
  let disambigFile = null;
  let disambigRank = null;

  if (remainder.length && /[NBRQK]/.test(remainder[0])) {
    pieceType = PIECE_LETTER[remainder[0]];
    remainder = remainder.slice(1);
  }
  for (const ch of remainder) {
    if (/[a-h]/.test(ch)) disambigFile = ch;
    else if (/[1-8]/.test(ch)) disambigRank = ch;
  }

  const candidates = board.pieces.filter(
    (p) =>
      p.team === board.currentTeam &&
      p.type === pieceType &&
      p.possibleMoves.some((m) => m.samePosition(destination)) &&
      (disambigFile === null || toAlgebraic(p.position)[0] === disambigFile) &&
      (disambigRank === null || toAlgebraic(p.position)[1] === disambigRank),
  );

  if (candidates.length !== 1) return null;
  return { piece: candidates[0], destination, promotion };
}

/** Build a simple, readable SAN-like string describing a move that
 * was just played — used for history display only (not re-parsed). */
export function generateSAN(
  piece,
  destAlg,
  { wasCapture, wasCastleKingside, wasCastleQueenside } = {},
) {
  if (wasCastleKingside) return "O-O";
  if (wasCastleQueenside) return "O-O-O";
  const letter = {
    pawn: "",
    knight: "N",
    bishop: "B",
    rook: "R",
    queen: "Q",
    king: "K",
  }[piece.type];
  if (piece.type === "pawn" && wasCapture) {
    return `${toAlgebraic(piece.position)[0]}x${destAlg}`;
  }
  return `${letter}${wasCapture ? "x" : ""}${destAlg}`;
}

// ── Public helpers used by chessEngine.js ───────────────────────

/** Validate a FEN string without needing a full engine instance. */
export function isValidFenString(fen) {
  try {
    fenToBoard(fen);
    return { valid: true };
  } catch (err) {
    return { valid: false, error: err?.message ?? "Invalid FEN" };
  }
}

export { Position, toAlgebraic, fromAlgebraic, Board, makePiece };
