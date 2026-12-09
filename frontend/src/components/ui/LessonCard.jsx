// ============================================================
// LessonCard.jsx
// Public lesson card used in the lesson grid and homepage.
// ============================================================

import { Link } from "react-router-dom";
import { BookOpen, Eye } from "lucide-react";
import { cn } from "@utils/cn";
import Badge from "@components/ui/Badge";
import { timeAgo } from "@utils/dateFormat";

export default function LessonCard({ lesson, className }) {
  if (!lesson) return null;

  const { title, slug, description, difficulty, section, updatedAt, _count } =
    lesson;
  const viewCount = _count?.views ?? 0;

  return (
    <Link
      to={`/lessons/${slug}`}
      className={cn(
        "group block rounded-xl border border-border bg-card p-5",
        "transition-all duration-200 hover:shadow-card-hover hover:-translate-y-0.5",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        className,
      )}
    >
      {/* Section tag */}
      {section && (
        <div className="flex items-center gap-2 mb-3">
          <span
            className="inline-block w-2 h-2 rounded-full shrink-0"
            style={{ backgroundColor: section.color ?? "#15b18b" }}
          />
          <span className="text-xs font-medium text-muted-foreground">
            {section.name}
          </span>
        </div>
      )}

      {/* Title */}
      <h3 className="text-sm font-semibold text-foreground leading-snug mb-2 group-hover:text-primary transition-colors line-clamp-2">
        {title}
      </h3>

      {/* Description */}
      {description && (
        <p className="text-xs text-muted-foreground leading-relaxed mb-4 line-clamp-2">
          {description}
        </p>
      )}

      {/* Footer */}
      <div className="flex items-center justify-between gap-2 mt-auto pt-3 border-t border-border">
        <div className="flex items-center gap-2">
          {difficulty && <Badge difficulty={difficulty} />}
        </div>
        <div className="flex items-center gap-3 text-xs text-muted-foreground">
          {viewCount > 0 && (
            <span className="flex items-center gap-1">
              <Eye className="w-3 h-3" /> {viewCount}
            </span>
          )}
          {updatedAt && (
            <span className="flex items-center gap-1">
              <BookOpen className="w-3 h-3" /> {timeAgo(updatedAt)}
            </span>
          )}
        </div>
      </div>
    </Link>
  );
}
