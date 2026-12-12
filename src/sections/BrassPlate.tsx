import type { ReactNode } from "react";

/**
 * A small brass name plate screwed onto the plank's front edge; dusty slots get a blank, tarnished one. `large` for
 * the big glasses of the widened shelf.
 */
export function BrassPlate({ children, tarnished = false, large = false }: { children: ReactNode; tarnished?: boolean; large?: boolean }) {
  const rivet = `size-[3px] ${tarnished ? "bg-[#4a3a2a]" : "bg-[#6b4a1c] shadow-[1px_1px_0_#fff1c2]"}`;
  return (
    <span
      className={`flex items-center font-pixel leading-none tracking-wider whitespace-nowrap uppercase ${
        large ? "gap-2 px-2 py-1 text-xs sm:text-sm" : "gap-1.5 px-1.5 py-[3px] text-[10px]"
      } ${
        tarnished
          ? "bg-[linear-gradient(#6e5a44,#4e3e2e)] text-[#7d6a52] shadow-[inset_0_1px_0_#8a7458,0_1px_0_#1a0e08]"
          : "bg-[linear-gradient(#ffe7a3,#e0b25a_45%,#a8732c)] text-[#3a2208] shadow-[inset_0_1px_0_#fff6d6,inset_0_-1px_0_#7a4f1c,0_1px_0_#1a0e08,0_0_10px_rgba(251,191,36,0.25)]"
      }`}
    >
      <span className={rivet} />
      {children}
      <span className={rivet} />
    </span>
  );
}
