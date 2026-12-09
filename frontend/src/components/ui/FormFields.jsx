// ============================================================
// Select.jsx — accessible styled select component
// ============================================================
import { forwardRef } from "react";
import { cn } from "@utils/cn";
import { ChevronDown } from "lucide-react";

export const Select = forwardRef(
  ({ className, children, label, error, hint, ...props }, ref) => (
    <div className="w-full space-y-1.5">
      {label && (
        <label className="block text-sm font-medium text-foreground">
          {label}
        </label>
      )}
      <div className="relative">
        <select
          ref={ref}
          className={cn(
            "flex h-10 w-full appearance-none rounded-md border border-input",
            "bg-background px-3 pr-8 py-2 text-sm text-foreground",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1",
            "disabled:cursor-not-allowed disabled:opacity-50 transition-colors",
            error && "border-destructive",
            className,
          )}
          {...props}
        >
          {children}
        </select>
        <ChevronDown className="absolute right-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
      </div>
      {error && <p className="text-xs text-destructive">{error}</p>}
      {hint && !error && (
        <p className="text-xs text-muted-foreground">{hint}</p>
      )}
    </div>
  ),
);
Select.displayName = "Select";

// ============================================================
// Textarea.jsx — resizable textarea
// ============================================================
export const Textarea = forwardRef(
  ({ className, label, error, hint, ...props }, ref) => (
    <div className="w-full space-y-1.5">
      {label && (
        <label className="block text-sm font-medium text-foreground">
          {label}
        </label>
      )}
      <textarea
        ref={ref}
        className={cn(
          "flex min-h-[80px] w-full rounded-md border border-input bg-background",
          "px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1",
          "disabled:cursor-not-allowed disabled:opacity-50 transition-colors resize-y",
          error && "border-destructive",
          className,
        )}
        {...props}
      />
      {error && <p className="text-xs text-destructive">{error}</p>}
      {hint && !error && (
        <p className="text-xs text-muted-foreground">{hint}</p>
      )}
    </div>
  ),
);
Textarea.displayName = "Textarea";

// ============================================================
// Checkbox.jsx — styled checkbox with label
// ============================================================
export function Checkbox({ id, label, description, className, ...props }) {
  return (
    <div className={cn("flex items-start gap-3", className)}>
      <input
        id={id}
        type="checkbox"
        className={cn(
          "mt-0.5 h-4 w-4 rounded border-input text-primary",
          "focus:ring-2 focus:ring-ring focus:ring-offset-1",
          "cursor-pointer accent-primary",
        )}
        {...props}
      />
      {(label || description) && (
        <div>
          {label && (
            <label
              htmlFor={id}
              className="text-sm font-medium text-foreground cursor-pointer"
            >
              {label}
            </label>
          )}
          {description && (
            <p className="text-xs text-muted-foreground mt-0.5">
              {description}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
