import { cn } from "@utils/cn";

const variants = {
  default: "bg-primary/10 text-primary border-primary/20",
  secondary: "bg-secondary text-secondary-foreground border-border",
  success:
    "bg-brand-500/10 text-brand-600 dark:text-brand-400 border-brand-500/20",
  destructive: "bg-destructive/10 text-destructive border-destructive/20",
  warning:
    "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20",
  outline: "bg-transparent border-border text-foreground",
};

const difficultyMap = {
  BEGINNER: "success",
  INTERMEDIATE: "warning",
  ADVANCED: "destructive",
};

export default function Badge({
  children,
  variant = "default",
  difficulty,
  className,
  ...props
}) {
  const v = difficulty ? (difficultyMap[difficulty] ?? "default") : variant;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium border",
        variants[v],
        className,
      )}
      {...props}
    >
      {difficulty
        ? difficulty.charAt(0) + difficulty.slice(1).toLowerCase()
        : children}
    </span>
  );
}
