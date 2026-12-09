// ============================================================
// AdminTopbar.jsx
// Top bar inside admin layout.
// Shows current page title derived from route + admin avatar.
// ============================================================

import { useLocation, Link } from "react-router-dom";
import { Sun, Moon, ExternalLink } from "lucide-react";
import useUiStore from "@store/uiStore";
import useAuthStore from "@store/authStore";
import ThemeSelector from "@components/ui/ThemeSelector";

// Map route segments to readable labels
const ROUTE_LABELS = {
  dashboard: "Dashboard",
  lessons: "Lessons",
  sections: "Sections",
  suggestions: "Suggestions",
  analytics: "Analytics",
  new: "New Lesson",
  edit: "Edit Lesson",
};

const getPageTitle = (pathname) => {
  const segments = pathname.split("/").filter(Boolean);
  // /admin/lessons/new → ['admin', 'lessons', 'new']
  const last = segments[segments.length - 1];
  const prev = segments[segments.length - 2];
  if (last === "edit") return `Edit Lesson`;
  return ROUTE_LABELS[last] ?? ROUTE_LABELS[prev] ?? "Admin";
};

export default function AdminTopbar() {
  const { pathname } = useLocation();
  const { theme, toggleTheme } = useUiStore();
  const admin = useAuthStore((s) => s.admin);

  const title = getPageTitle(pathname);
  const initials = admin?.name
    ? admin.name
        .split(" ")
        .map((w) => w[0])
        .join("")
        .slice(0, 2)
        .toUpperCase()
    : "A";

  return (
    <header className="h-16 flex items-center justify-between px-6 border-b border-border bg-background/80 backdrop-blur-sm shrink-0">
      {/* Page title */}
      <div>
        <h1 className="text-base font-semibold text-foreground">{title}</h1>
        <p className="text-xs text-muted-foreground">Admin Dashboard</p>
      </div>

      {/* Right actions */}
      <div className="flex items-center gap-3">
        {/* Visit public site */}
        <Link
          to="/"
          target="_blank"
          className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-primary transition-colors"
        >
          <ExternalLink className="w-3.5 h-3.5" />
          Public site
        </Link>

        {/* Color theme */}
        <ThemeSelector />

        {/* Theme toggle */}
        <button
          onClick={toggleTheme}
          className="p-2 rounded-md text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors"
          aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
        >
          {theme === "dark" ? (
            <Sun className="w-4 h-4" />
          ) : (
            <Moon className="w-4 h-4" />
          )}
        </button>

        {/* Admin avatar */}
        <div
          className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center text-xs font-semibold text-primary select-none"
          title={admin?.name ?? "Admin"}
        >
          {initials}
        </div>
      </div>
    </header>
  );
}
