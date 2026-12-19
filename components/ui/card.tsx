import type { ReactNode } from "react";

export function Card({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <section
      className={`rounded-[20px] border border-[#E5EAF2] bg-white shadow-[0_2px_12px_rgba(11,36,71,0.04)] ${className}`}
    >
      {children}
    </section>
  );
}
