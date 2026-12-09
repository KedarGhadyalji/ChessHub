// ============================================================
// Footer.jsx
// Public site footer. Minimal, chess-themed.
// ============================================================

import { Link } from "react-router-dom";

const LINKS = [
  { label: "Lessons", to: "/lessons" },
  { label: "Search", to: "/search" },
  { label: "Contact", to: "/contact" },
  { label: "Admin", to: "/admin/login" },
];

export default function Footer() {
  return (
    <footer className="border-t border-border bg-background-subtle mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-6">
          {/* Brand */}
          <div className="flex items-center gap-2.5">
            <span className="text-2xl select-none">♞</span>
            <div>
              <p className="font-chess font-semibold text-foreground">
                Chess<span className="text-primary">Hub</span>
              </p>
              <p className="text-xs text-muted-foreground">
                Free chess education for everyone
              </p>
            </div>
          </div>

          {/* Nav links */}
          <nav className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2">
            {LINKS.map(({ label, to }) => (
              <Link
                key={to}
                to={to}
                className="text-sm text-muted-foreground hover:text-primary transition-colors"
              >
                {label}
              </Link>
            ))}
          </nav>
        </div>

        {/* Bottom line */}
        <div className="mt-8 pt-6 border-t border-border flex flex-col sm:flex-row items-center justify-between gap-2">
          <p className="text-xs text-muted-foreground">
            © {new Date().getFullYear()} Chess Knowledge Hub. All rights
            reserved.
          </p>
          <p className="text-xs text-muted-foreground flex items-center gap-1">
            Made with <span className="text-primary">♥</span> for chess learners
          </p>
        </div>
      </div>
    </footer>
  );
}
