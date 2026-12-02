import Link from "next/link";
import { CakeSlice } from "lucide-react";

export function Logo({ light = false }: { light?: boolean }) {
  return (
    <Link href="/" className="flex items-center gap-2.5" aria-label="Tedose home">
      <span
        className={`grid size-11 place-items-center rounded-full ring-2 ${
          light ? "bg-white ring-white/30" : "bg-brand-50 ring-brand-100"
        }`}
      >
        <CakeSlice className="size-5 text-brand-600" strokeWidth={2.2} />
      </span>
      <span className="leading-none">
        <span
          className={`block text-xl font-extrabold tracking-tight ${
            light ? "text-white" : "text-brand-600"
          }`}
        >
          Tedose
        </span>
        <span
          className={`mt-1 block whitespace-nowrap text-[9px] font-bold uppercase tracking-[0.18em] ${
            light ? "text-brand-200" : "text-brand-400"
          }`}
        >
          …Bake &apos;n&apos; Cream…
        </span>
      </span>
    </Link>
  );
}
