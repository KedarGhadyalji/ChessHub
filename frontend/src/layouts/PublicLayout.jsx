// ============================================================
// PublicLayout.jsx
// Wraps all public-facing pages with Navbar and Footer.
// Outlet renders the matched child route.
// ============================================================

import { Outlet, useLocation } from "react-router-dom";
import { useEffect } from "react";
import Navbar from "@components/layout/Navbar";
import Footer from "@components/layout/Footer";

export default function PublicLayout() {
  const { pathname } = useLocation();

  // Scroll to top on route change
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [pathname]);

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      <Navbar />
      <main className="flex-1">
        <Outlet />
      </main>
      <Footer />
    </div>
  );
}
