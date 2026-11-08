// ============================================================
// AdminLayout.jsx
// Shared shell for all admin pages.
// Renders AdminSidebar + AdminTopbar + scrollable content area.
// ============================================================

import { Outlet } from "react-router-dom";
import AdminSidebar from "@components/layout/AdminSidebar";
import AdminTopbar from "@components/layout/AdminTopbar";
import useUiStore from "@store/uiStore";
import { cn } from "@utils/cn";

export default function AdminLayout() {
  const sidebarCollapsed = useUiStore((s) => s.sidebarCollapsed);

  return (
    <div className="min-h-screen flex bg-background text-foreground">
      {/* Sidebar */}
      <AdminSidebar />

      {/* Main column */}
      <div
        className={cn(
          "flex-1 flex flex-col transition-all duration-200",
          sidebarCollapsed ? "ml-16" : "ml-60",
        )}
      >
        <AdminTopbar />
        <main className="flex-1 p-6 overflow-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
