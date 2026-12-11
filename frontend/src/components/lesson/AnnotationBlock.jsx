// ============================================================
// AnnotationBlock.jsx
// Renders an ANNOTATION block in the public lesson viewer.
// Shows arrows and highlighted squares over a position.
// ============================================================

import ChessboardViewer from "@components/chess/ChessboardViewer";
import { sideLabel } from "@utils/chessUtils";

const COLOR_LABELS = {
  "0,163,108": "Key move",
  "220,60,60": "Threat",
  "50,130,220": "Plan",
  "240,180,10": "Idea",
  "240,120,30": "Alternative",
};

function colorLabel(color = "") {
  const key = Object.keys(COLOR_LABELS).find((k) => color.includes(k));
  return key ? COLOR_LABELS[key] : null;
}

export default function AnnotationBlock({ content }) {
  if (!content?.fen) return null;

  const {
    fen,
    orientation = "white",
    arrows = [],
    highlights = [],
    caption,
  } = content;

  return (
    <div className="rounded-xl bg-card border border-border p-4 sm:p-6 space-y-4">
      {/* Legend */}
      {arrows.length > 0 && (
        <div className="flex flex-wrap gap-3">
          {arrows.map((a, i) => (
            <div key={i} className="flex items-center gap-1.5">
              <span
                className="w-6 h-1.5 rounded-full shrink-0"
                style={{ backgroundColor: a.color ?? "rgba(0,163,108,0.85)" }}
              />
              <span className="text-xs text-muted-foreground">
                {a.from}→{a.to}
                {colorLabel(a.color) && (
                  <span className="ml-1 opacity-60">
                    ({colorLabel(a.color)})
                  </span>
                )}
              </span>
            </div>
          ))}
        </div>
      )}

      {/* Side to move */}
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

      {/* Board — full width, let ChessboardViewer measure itself */}
      <ChessboardViewer
        fen={fen}
        orientation={orientation}
        arrows={arrows}
        highlights={highlights}
        caption={caption}
      />
    </div>
  );
}
