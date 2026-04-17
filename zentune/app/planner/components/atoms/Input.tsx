import { InputHTMLAttributes, forwardRef } from "react";

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ label, className = "", ...props }, ref) => {
    return (
      <div className="flex flex-col gap-2">
        {label && (
          <label className="text-sm text-[var(--foreground-secondary)]">
            {label}
          </label>
        )}
        <input
          ref={ref}
          className={`
            px-4 py-3
            bg-white/5
            border border-white/10
            rounded-lg
            text-white
            placeholder:text-white/30
            focus:border-[var(--emerald)]
            focus:outline-none
            focus:ring-2
            focus:ring-[var(--emerald)]/20
            transition-all duration-200
            ${className}
          `}
          {...props}
        />
      </div>
    );
  }
);

Input.displayName = "Input";
