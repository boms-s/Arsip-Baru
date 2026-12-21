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
      className={`rounded-[20px] border border-[#DCE6F5] bg-white shadow-[0_6px_22px_rgba(10,38,92,0.06)] ${className}`}
    >
      {children}
    </section>
  );
}
