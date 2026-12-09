// ============================================================
// StatCard.jsx
// Admin dashboard stat card. Displays a metric with an
// optional icon, trend indicator, and sub-label.
// ============================================================

import { cn } from "@utils/cn";
import { TrendingUp, TrendingDown, Minus } from "lucide-react";

export default function StatCard({
  title,
  value,
  subValue,
  icon: Icon,
  trend, // 'up' | 'down' | 'neutral'
  trendLabel,
  accent = "default", // 'default' | 'green' | 'blue' | 'amber' | 'red'
  className,
}) {
  const accents = {
    default: "text-primary bg-primary/10",
    green: "text-brand-500 bg-brand-500/10",
    blue: "text-blue-500 bg-blue-500/10",
    amber: "text-amber-500 bg-amber-500/10",
    red: "text-destructive bg-destructive/10",
  };

  const trendColors = {
    up: "text-brand-500",
    down: "text-destructive",
    neutral: "text-muted-foreground",
  };
  const TrendIcon =
    trend === "up" ? TrendingUp : trend === "down" ? TrendingDown : Minus;

  return (
    <div
      className={cn(
        "rounded-xl border border-border bg-card p-5 space-y-3",
        className,
      )}
    >
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-muted-foreground">{title}</p>
        {Icon && (
          <div
            className={cn(
              "w-9 h-9 rounded-lg flex items-center justify-center",
              accents[accent],
            )}
          >
            <Icon className="w-4 h-4" />
          </div>
        )}
      </div>

      <div>
        <p className="text-2xl font-bold text-foreground tabular-nums">
          {value ?? "—"}
        </p>
        {subValue && (
          <p className="text-xs text-muted-foreground mt-0.5">{subValue}</p>
        )}
      </div>

      {trendLabel && (
        <div
          className={cn(
            "flex items-center gap-1.5 text-xs font-medium",
            trendColors[trend ?? "neutral"],
          )}
        >
          <TrendIcon className="w-3.5 h-3.5" />
          {trendLabel}
        </div>
      )}
    </div>
  );
}
