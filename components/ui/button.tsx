import type { ButtonHTMLAttributes, ReactNode, Ref } from "react";

export type ButtonVariant =
  | "primary"
  | "navy"
  | "gold"
  | "success"
  | "danger"
  | "dangerOutline"
  | "ghost"
  | "outline";

export type ButtonSize = "sm" | "md" | "lg";

const variantStyles: Record<ButtonVariant, string> = {
  primary:
    "bg-[#1D5FE0] text-white hover:bg-[#174EC0] shadow-xs focus-visible:ring-[#1D5FE0]",
  navy: "bg-[#0B2447] text-white hover:bg-[#123463] shadow-xs focus-visible:ring-[#0B2447]",
  gold: "bg-[#C9A24B] text-[#0B2447] hover:bg-[#B8913A] shadow-xs focus-visible:ring-[#C9A24B]",
  success:
    "bg-[#1E8E5A] text-white hover:bg-[#177449] shadow-xs focus-visible:ring-[#1E8E5A]",
  danger:
    "bg-[#D61F26] text-white hover:bg-[#B91C1C] shadow-xs focus-visible:ring-[#D61F26]",
  dangerOutline:
    "border border-[#F8B4B4] bg-white text-[#D61F26] hover:bg-[#FEF2F2] focus-visible:ring-[#D61F26]",
  ghost:
    "bg-transparent text-[#6B7A90] hover:bg-[#F5F7FB] hover:text-[#0B2447] focus-visible:ring-[#1D5FE0]",
  outline:
    "border border-[#E5EAF2] bg-white text-[#0B2447] hover:bg-[#F5F7FB] focus-visible:ring-[#1D5FE0]",
};

const sizeStyles: Record<ButtonSize, string> = {
  sm: "min-h-[38px] rounded-lg px-3.5 py-2 text-xs font-semibold",
  md: "min-h-[44px] rounded-xl px-5 py-2.5 text-sm font-semibold",
  lg: "min-h-[48px] rounded-xl px-6 py-3 text-[15px] font-semibold",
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
