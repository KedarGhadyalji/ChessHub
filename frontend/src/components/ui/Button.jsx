import { forwardRef } from "react";
import { cn } from "@utils/cn";
import { Loader2 } from "lucide-react";

const variants = {
  default: "bg-primary text-primary-foreground hover:bg-primary/90 shadow-sm",
  destructive:
    "bg-destructive text-destructive-foreground hover:bg-destructive/90 shadow-sm",
  outline:
    "border border-input bg-background hover:bg-secondary hover:text-foreground",
  secondary: "bg-secondary text-secondary-foreground hover:bg-secondary/80",
  ghost: "hover:bg-secondary hover:text-foreground",
  link: "text-primary underline-offset-4 hover:underline p-0 h-auto",
};

const sizes = {
  sm: "h-8  px-3 text-xs rounded-md gap-1.5",
  md: "h-10 px-4 text-sm rounded-md gap-2",
  lg: "h-11 px-6 text-sm rounded-md gap-2",
  icon: "h-9 w-9 rounded-md",
};

const Button = forwardRef(
  (
    {
      children,
      className,
      variant = "default",
      size = "md",
      isLoading = false,
      disabled,
      leftIcon,
      rightIcon,
      as: Comp = "button", // Grab the element or component type, default to "button"
      ...props
    },
    ref,
  ) => {
    // If it's a native button, pass the disabled type properties safely
    const isButton = Comp === "button";

    return (
      <Comp
        ref={ref}
        disabled={isButton ? disabled || isLoading : undefined}
        className={cn(
          "inline-flex items-center justify-center font-medium transition-colors",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
          "disabled:pointer-events-none disabled:opacity-50",
          variants[variant],
          sizes[size],
          className,
        )}
        {...props}
      >
        {isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : leftIcon}
        {children}
        {!isLoading && rightIcon}
      </Comp>
    );
  },
);

Button.displayName = "Button";
export default Button;
