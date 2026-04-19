import { motion } from "framer-motion";
import { forwardRef } from "react";
import type { ComponentPropsWithoutRef } from "react";

interface ButtonProps extends ComponentPropsWithoutRef<"button"> {
  variant?: "primary" | "secondary" | "portal" | "ghost";
  children: React.ReactNode;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ variant = "primary", children, className = "", ...props }, ref) => {
    const baseStyles = "px-6 py-3 rounded-lg transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed";

    const variantStyles = {
      primary: "bg-[var(--emerald)] text-white hover:bg-[var(--emerald-dark)] shadow-lg shadow-emerald-500/20",
      secondary: "border border-white/20 text-white hover:bg-white/5 backdrop-blur-sm",
      portal: "bg-[var(--purple)] text-white hover:bg-[var(--purple-dark)] shadow-lg shadow-purple-500/20",
      ghost: "text-white/70 hover:text-white hover:bg-white/5"
    };

    return (
      <motion.button
        ref={ref}
        whileHover={{ scale: 1.02 }}
        whileTap={{ scale: 0.98 }}
        className={`${baseStyles} ${variantStyles[variant]} ${className}`}
        {...(props as any)}
      >
        {children}
      </motion.button>
    );
  }
);

Button.displayName = "Button";
