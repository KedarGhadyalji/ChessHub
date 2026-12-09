// ============================================================
// Dialog.jsx
// Accessible modal dialog. Uses native <dialog> element +
// CSS backdrop. Traps focus, closes on Escape or backdrop click.
// ============================================================

import { useEffect, useRef } from "react";
import { X } from "lucide-react";
import { cn } from "@utils/cn";

export default function Dialog({
  open,
  onClose,
  title,
  description,
  children,
  className,
  size = "md", // 'sm' | 'md' | 'lg' | 'xl' | 'full'
}) {
  const ref = useRef(null);

  const sizes = {
    sm: "max-w-sm",
    md: "max-w-md",
    lg: "max-w-lg",
    xl: "max-w-2xl",
    full: "max-w-5xl",
  };

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open) {
      if (!dialog.open) dialog.showModal();
    } else {
      if (dialog.open) dialog.close();
    }
  }, [open]);

  // Close on backdrop click
  const handleClick = (e) => {
    if (e.target === ref.current) onClose?.();
  };

  return (
    <dialog
      ref={ref}
      onClick={handleClick}
      onClose={onClose}
      className={cn(
        "rounded-xl border border-border bg-card text-card-foreground shadow-xl",
        "p-0 backdrop:bg-black/50 backdrop:backdrop-blur-sm",
        "w-full mx-4 animate-fade-in",
        sizes[size],
        className,
      )}
    >
      {/* Header */}
      {(title || onClose) && (
        <div className="flex items-start justify-between gap-4 p-6 pb-4 border-b border-border">
          <div>
            {title && (
              <h2 className="text-base font-semibold text-foreground">
                {title}
              </h2>
            )}
            {description && (
              <p className="text-sm text-muted-foreground mt-1">
                {description}
              </p>
            )}
          </div>
          {onClose && (
            <button
              onClick={onClose}
              className="shrink-0 rounded-md p-1 text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors"
              aria-label="Close dialog"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      )}

      {/* Body */}
      <div className="p-6">{children}</div>
    </dialog>
  );
}

// Convenience footer component
export function DialogFooter({ children, className }) {
  return (
    <div
      className={cn(
        "flex items-center justify-end gap-3 pt-4 border-t border-border mt-4",
        className,
      )}
    >
      {children}
    </div>
  );
}
