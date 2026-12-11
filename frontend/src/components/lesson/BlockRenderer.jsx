// ============================================================
// BlockRenderer.jsx
// Central dispatcher — renders the correct component for
// each lesson block type. Used by LessonViewerPage.
// ============================================================

import TextBlock from "./TextBlock";
import ChessboardBlock from "./ChessboardBlock";
import AnnotationBlock from "./AnnotationBlock";
import AnimationBlock from "./AnimationBlock";

export default function BlockRenderer({ block }) {
  if (!block) return null;

  switch (block.type) {
    case "TEXT":
      return <TextBlock content={block.content} />;

    case "CHESSBOARD":
      return <ChessboardBlock content={block.content} />;

    case "ANNOTATION":
      return <AnnotationBlock content={block.content} />;

    case "ANIMATION":
      return <AnimationBlock blockId={block.id} content={block.content} />;

    default:
      return (
        <div className="rounded-md border border-border bg-muted/30 px-4 py-3 text-xs text-muted-foreground font-mono">
          Unknown block type: {block.type}
        </div>
      );
  }
}
