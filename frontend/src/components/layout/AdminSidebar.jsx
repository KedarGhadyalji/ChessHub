// ============================================================
// AdminSidebar.jsx
// Fixed left sidebar for the admin dashboard.
// Supports collapsed (icon-only) mode.
// ============================================================

import { NavLink, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  BookOpen,
  Layers,
  MessageSquare,
  BarChart2,
  LogOut,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { cn } from "@utils/cn";
import useUiStore from "@store/uiStore";
import useAuthStore from "@store/authStore";

const NAV_ITEMS = [
  { label: "Dashboard", to: "/admin/dashboard", icon: LayoutDashboard },
  { label: "Lessons", to: "/admin/lessons", icon: BookOpen },
  { label: "Sections", to: "/admin/sections", icon: Layers },
  { label: "Suggestions", to: "/admin/suggestions", icon: MessageSquare },
  { label: "Analytics", to: "/admin/analytics", icon: BarChart2 },
];

export default function AdminSidebar() {
  const { sidebarCollapsed, toggleSidebar } = useUiStore();
  const logout = useAuthStore((s) => s.logout);
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/admin/login");
  };

  return (
    <aside
      className={cn(
        "fixed left-0 top-0 h-full z-40 flex flex-col",
        "bg-card border-r border-border transition-all duration-200",
        sidebarCollapsed ? "w-16" : "w-60",
      )}
    >
      {/* Logo */}
      <div
        className={cn(
          "h-16 flex items-center border-b border-border shrink-0 px-4 gap-3",
          sidebarCollapsed && "justify-center px-0",
        )}
      >
        <span className="text-2xl select-none shrink-0">♞</span>
        {!sidebarCollapsed && (
          <span className="font-chess font-semibold text-foreground truncate">
            Chess<span className="text-primary">Hub</span>
            <span className="block text-[10px] font-sans font-normal text-muted-foreground -mt-0.5">
              Admin
            </span>
          </span>
        )}
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto py-4 px-2 space-y-1">
        {NAV_ITEMS.map(({ label, to, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            title={sidebarCollapsed ? label : undefined}
            className={({ isActive }) =>
              cn(
                "flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-medium transition-colors",
                "hover:bg-secondary hover:text-foreground",
                isActive
                  ? "bg-primary/10 text-primary"
                  : "text-muted-foreground",
                sidebarCollapsed && "justify-center px-0",
              )
            }
          >
            <Icon className="w-4 h-4 shrink-0" />
            {!sidebarCollapsed && <span className="truncate">{label}</span>}
          </NavLink>
        ))}
      </nav>

      {/* Footer: logout + collapse toggle */}
      <div className="border-t border-border p-2 space-y-1 shrink-0">
        <button
          onClick={handleLogout}
          title={sidebarCollapsed ? "Logout" : undefined}
          className={cn(
            "w-full flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-medium",
            "text-muted-foreground hover:bg-destructive/10 hover:text-destructive transition-colors",
            sidebarCollapsed && "justify-center px-0",
          )}
        >
          <LogOut className="w-4 h-4 shrink-0" />
          {!sidebarCollapsed && "Logout"}
        </button>

        <button
          onClick={toggleSidebar}
          className={cn(
            "w-full flex items-center gap-3 px-3 py-2.5 rounded-md text-sm",
            "text-muted-foreground hover:bg-secondary hover:text-foreground transition-colors",
            sidebarCollapsed && "justify-center px-0",
          )}
          aria-label={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
        >
          {sidebarCollapsed ? (
            <ChevronRight className="w-4 h-4" />
          ) : (
            <>
              <ChevronLeft className="w-4 h-4" />
              <span>Collapse</span>
            </>
          )}
        </button>
      </div>
    </aside>
  );
}
