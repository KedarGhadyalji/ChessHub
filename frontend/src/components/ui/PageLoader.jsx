// ============================================================
// PageLoader.jsx
// Full-screen centered spinner shown while lazy-loaded route
// chunks are being fetched. Used by all Suspense boundaries.
// ============================================================

export default function PageLoader() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-background">
      <div className="flex flex-col items-center gap-4">
        {/* Chess king SVG spinner */}
        <div className="relative w-12 h-12">
          <div className="absolute inset-0 rounded-full border-4 border-primary/20" />
          <div className="absolute inset-0 rounded-full border-4 border-transparent border-t-primary animate-spin" />
          <span className="absolute inset-0 flex items-center justify-center text-2xl select-none">
            ♔
          </span>
        </div>
        <p className="text-sm text-muted-foreground animate-pulse">Loading…</p>
      </div>
    </div>
  );
}
