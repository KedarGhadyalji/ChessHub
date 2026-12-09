// ============================================================
// ToastLayer.jsx
// Renders the active toast queue from uiStore in a fixed
// bottom-right stack. Dismisses on click or timeout.
// ============================================================

import { cn } from "@utils/cn";
import useUiStore from "@store/uiStore";
import { X, CheckCircle, AlertCircle, Info } from "lucide-react";

const icons = {
  success: <CheckCircle className="w-4 h-4 text-brand-500 shrink-0" />,
  error: <AlertCircle className="w-4 h-4 text-destructive shrink-0" />,
  info: <Info className="w-4 h-4 text-primary shrink-0" />,
  default: null,
};

const borders = {
  success: "border-l-brand-500",
  error: "border-l-destructive",
  info: "border-l-primary",
  default: "border-l-border",
};

export default function ToastLayer() {
  const { toasts, dismissToast } = useUiStore();

  if (!toasts.length) return null;

  return (
    <div
      aria-live="polite"
      className="fixed bottom-4 right-4 z-[9999] flex flex-col gap-2 max-w-sm w-full pointer-events-none"
    >
      {toasts.map((toast) => (
        <div
          key={toast.id}
          onClick={() => dismissToast(toast.id)}
          className={cn(
            "pointer-events-auto flex items-start gap-3 p-4 rounded-lg",
            "bg-card border border-border border-l-4 shadow-card-hover",
            "animate-slide-up cursor-pointer",
            borders[toast.type] ?? borders.default,
          )}
        >
          {icons[toast.type]}
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-foreground leading-snug">
              {toast.title}
            </p>
            {toast.message && (
              <p className="text-xs text-muted-foreground mt-0.5 leading-snug">
                {toast.message}
              </p>
            )}
          </div>
          <button
            onClick={(e) => {
              e.stopPropagation();
              dismissToast(toast.id);
            }}
            className="shrink-0 text-muted-foreground hover:text-foreground transition-colors"
            aria-label="Dismiss"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      ))}
    </div>
  );
}
