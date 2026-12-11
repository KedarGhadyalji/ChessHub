// ============================================================
// ChessboardBlock.jsx
// Renders a static CHESSBOARD block in the public viewer.
//
// Supports the same arrows/highlights annotations as the
// ANNOTATION and ANIMATION blocks — every block that shows a
// chessboard has access to the same annotation capability now,
// instead of only some of them.
// ============================================================

import ChessboardViewer from "@components/chess/ChessboardViewer";
import { sideLabel } from "@utils/chessUtils";

export default function ChessboardBlock({ content }) {
  if (!content?.fen) return null;

  const {
    fen,
    orientation = "white",
    caption,
    arrows = [],
    highlights = [],
  } = content;

  return (
    <div className="rounded-xl bg-card border border-border p-4 sm:p-6 space-y-4">
      <div className="flex items-center gap-2">
        <span
          className="w-3 h-3 rounded-full border-2 border-border shrink-0"
          style={{
            backgroundColor: sideLabel(fen) === "White" ? "#fff" : "#111",
          }}
        />
        <span className="text-xs text-muted-foreground font-medium">
          {sideLabel(fen)} to move
        </span>
      </div>

      <ChessboardViewer
        fen={fen}
        orientation={orientation}
        caption={caption}
        arrows={arrows}
        highlights={highlights}
      />
    </div>
  );
}
