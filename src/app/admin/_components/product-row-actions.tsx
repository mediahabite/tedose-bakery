"use client";

import Link from "next/link";
import { useTransition } from "react";
import { Eye, EyeOff, Loader2, Pencil } from "lucide-react";
import { setProductActive } from "../actions";

export function ProductRowActions({ id, active }: { id: string; active: boolean }) {
  const [pending, start] = useTransition();
  return (
    <div className="flex shrink-0 items-center gap-1">
      <button
        type="button"
        disabled={pending}
        onClick={() => start(() => setProductActive(id, !active))}
        className="grid size-9 place-items-center rounded-md text-neutral-500 hover:bg-neutral-100 hover:text-brand-600"
        aria-label={active ? "Hide from shop" : "Show in shop"}
        title={active ? "Hide from shop" : "Show in shop"}
      >
        {pending ? <Loader2 className="size-4 animate-spin" /> : active ? <Eye className="size-4" /> : <EyeOff className="size-4" />}
      </button>
      <Link
        href={`/admin/products/${id}`}
        className="grid size-9 place-items-center rounded-md text-neutral-500 hover:bg-neutral-100 hover:text-brand-600"
        aria-label="Edit"
      >
        <Pencil className="size-4" />
      </Link>
    </div>
  );
}
