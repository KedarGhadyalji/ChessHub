// ============================================================
// SectionCard.jsx
// Homepage section card linking to the filtered lessons page.
// ============================================================

import { Link } from "react-router-dom";
import { cn } from "@utils/cn";

const SECTION_ICONS = {
  crown: "♛",
  sword: "⚔",
  book: "📖",
  layout: "♟",
  chess: "♙",
  brain: "🧠",
  flag: "🏁",
  default: "♞",
};

export default function SectionCard({ section, className }) {
  if (!section) return null;
  const { name, slug, description, icon, color, _count } = section;
  const lessonCount = _count?.lessons ?? 0;
  const emoji = SECTION_ICONS[icon] ?? SECTION_ICONS.default;

  return (
    <Link
      to={`/lessons?section=${slug}`}
      className={cn(
        "group block rounded-xl border border-border bg-card p-5",
        "transition-all duration-200 hover:shadow-card-hover hover:-translate-y-0.5",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        className,
      )}
    >
      {/* Icon circle */}
      <div
        className="w-10 h-10 rounded-lg flex items-center justify-center text-xl mb-4 transition-transform group-hover:scale-110"
        style={{ backgroundColor: color ? `${color}22` : "#15b18b22" }}
      >
        {emoji}
      </div>

      {/* Name */}
      <h3
        className="text-sm font-semibold mb-1 group-hover:opacity-80 transition-opacity"
        style={{ color: color ?? "#15b18b" }}
      >
        {name}
      </h3>

      {/* Description */}
      {description && (
        <p className="text-xs text-muted-foreground leading-relaxed line-clamp-2 mb-3">
          {description}
        </p>
      )}

      {/* Lesson count */}
      <p className="text-xs text-muted-foreground">
        {lessonCount} {lessonCount === 1 ? "lesson" : "lessons"}
      </p>
    </Link>
  );
}
