"use client";

import { useEffect, useState } from "react";
import { CheckCircle2 } from "lucide-react";

type Toast = { id: number; message: string };
let push: ((message: string) => void) | null = null;

/** Show a short confirmation message at the bottom of the screen. */
export function toast(message: string) {
  push?.(message);
}

export function Toaster() {
  const [toasts, setToasts] = useState<Toast[]>([]);

  useEffect(() => {
    let n = 0;
    push = (message) => {
      const id = ++n;
      setToasts((t) => [...t.slice(-2), { id, message }]);
      setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 2600);
    };
    return () => {
      push = null;
    };
  }, []);

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 bottom-6 z-[60] flex flex-col items-center gap-2 px-4"
    >
      {toasts.map((t) => (
        <div
          key={t.id}
          className="flex items-center gap-2 rounded-lg bg-brand-900 px-4 py-3 text-sm font-medium text-white shadow-xl"
        >
          <CheckCircle2 className="size-4 text-brand-300" />
          {t.message}
        </div>
      ))}
    </div>
  );
}
