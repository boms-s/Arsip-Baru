import type { ButtonHTMLAttributes, ReactNode, Ref } from "react";

export type ButtonVariant =
  | "primary"
  | "navy"
  | "gold"
  | "success"
  | "purple"
  | "danger"
  | "dangerOutline"
  | "ghost"
  | "outline";

export type ButtonSize = "sm" | "md" | "lg";

const variantStyles: Record<ButtonVariant, string> = {
  primary:
    "bg-gradient-to-b from-[#2470FA] to-[#1551CC] text-white hover:from-[#1B62E6] hover:to-[#1043B2] shadow-[0_4px_12px_rgba(29,99,237,0.28)] focus-visible:ring-[#1D63ED]",
  navy: "bg-gradient-to-b from-[#0E347A] to-[#08204D] text-white hover:from-[#134298] hover:to-[#0B2A63] shadow-[0_4px_12px_rgba(8,32,77,0.24)] focus-visible:ring-[#08204D]",
  gold: "bg-gradient-to-r from-[#FCE9A8] via-[#F4CE65] to-[#E5B13B] text-[#08204D] hover:brightness-105 shadow-[0_4px_12px_rgba(234,185,73,0.32)] focus-visible:ring-[#EAB949]",
  success:
    "bg-gradient-to-b from-[#22B55C] to-[#15803D] text-white hover:from-[#1EA152] hover:to-[#126C33] shadow-[0_4px_12px_rgba(22,163,74,0.28)] focus-visible:ring-[#16A34A]",
  purple:
    "bg-gradient-to-b from-[#7C5CFF] to-[#5B3CE0] text-white hover:from-[#6D4AF2] hover:to-[#4D30C9] shadow-[0_4px_12px_rgba(124,92,255,0.28)] focus-visible:ring-[#7C5CFF]",
  danger:
    "bg-gradient-to-b from-[#EF4444] to-[#DC2626] text-white hover:from-[#DC2626] hover:to-[#B91C1C] shadow-[0_4px_12px_rgba(220,38,38,0.28)] focus-visible:ring-[#DC2626]",
  dangerOutline:
    "border border-[#FCA5A5] bg-white text-[#DC2626] hover:bg-[#FEF2F2] focus-visible:ring-[#DC2626]",
  ghost:
    "bg-transparent text-[#60728D] hover:bg-[#EEF4FC] hover:text-[#08204D] focus-visible:ring-[#1D63ED]",
  outline:
    "border border-[#DCE6F5] bg-white text-[#08204D] hover:bg-[#F1F6FE] focus-visible:ring-[#1D63ED]",
};

const sizeStyles: Record<ButtonSize, string> = {
  sm: "min-h-[38px] rounded-xl px-3.5 py-2 text-xs font-semibold",
  md: "min-h-[42px] rounded-xl px-4.5 py-2 text-sm font-semibold",
  lg: "min-h-[46px] rounded-xl px-6 py-2.5 text-[15px] font-semibold",
};

export function Button({
  ref,
  variant = "primary",
  size = "md",
  className = "",
  type = "button",
  children,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  ref?: Ref<HTMLButtonElement>;
  variant?: ButtonVariant;
  size?: ButtonSize;
  children: ReactNode;
}) {
  return (
    <button
      ref={ref}
      type={type}
      className={`inline-flex items-center justify-center gap-2 transition duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-55 ${variantStyles[variant]} ${sizeStyles[size]} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
