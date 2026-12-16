"use client";

import { useSyncExternalStore } from "react";
import clsx from "clsx";

type Toast = {
  id: number;
  message: string;
  tone: "neutral" | "error";
  action?: { label: string; onClick: () => void };
  leaving?: boolean;
};

type ToastInput = Omit<Toast, "id" | "leaving" | "tone"> & {
  tone?: Toast["tone"];
  /** Errors stay until dismissed. */
  duration?: number;
};

let toasts: Toast[] = [];
let nextId = 1;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((listener) => listener());
const EMPTY: Toast[] = [];

export function dismissToast(id: number) {
  toasts = toasts.map((t) => (t.id === id ? { ...t, leaving: true } : t));
  emit();
  window.setTimeout(() => {
    toasts = toasts.filter((t) => t.id !== id);
    emit();
  }, 220);
}

/** One toast at a time: a new one replaces the last. */
export function toast({ duration, tone = "neutral", ...input }: ToastInput) {
  const id = nextId++;
  toasts.filter((t) => !t.leaving).forEach((t) => dismissToast(t.id));
  toasts = [...toasts, { id, tone, ...input }];
  emit();

  const life = duration ?? (tone === "error" ? 0 : 2600);
  if (life > 0) window.setTimeout(() => dismissToast(id), life);
  return id;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function Toaster() {
  const items = useSyncExternalStore(subscribe, () => toasts, () => EMPTY);

  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed inset-x-4 bottom-4 z-toast grid justify-items-center pb-[env(safe-area-inset-bottom)]"
    >
      {items.map((t) => (
        <div
          key={t.id}
          data-leaving={t.leaving ? "" : undefined}
          className={clsx(
            "sc-toast pointer-events-auto col-start-1 row-start-1 flex max-w-md items-center gap-3 rounded-panel py-2.5 pr-2.5 pl-5 shadow-popover",
            t.tone === "error" ? "bg-danger-soft text-ink ring-1 ring-danger/50" : "bg-raised text-ink ring-1 ring-line-gold"
          )}
        >
          <p className="py-1 font-medium">{t.message}</p>
          {t.action ? (
            <button
              type="button"
              className="press min-h-10 pointer-coarse:min-h-11 shrink-0 rounded-control px-3 font-semibold text-green-ink hover:bg-raised-hover"
              onClick={() => {
                t.action?.onClick();
                dismissToast(t.id);
              }}
            >
              {t.action.label}
            </button>
          ) : null}
          <button
            type="button"
            aria-label="Dismiss"
            className="press grid size-10 pointer-coarse:size-11 shrink-0 place-items-center rounded-control text-ink-muted hover:bg-raised-hover hover:text-ink"
            onClick={() => dismissToast(t.id)}
          >
            <svg viewBox="0 0 20 20" className="size-4" aria-hidden>
              <path d="M5 5l10 10M15 5L5 15" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
          </button>
        </div>
      ))}
    </div>
  );
}
