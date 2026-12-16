"use client";

import { useEffect, useState } from "react";
import clsx from "clsx";

type ClockProps = {
  timeRemainingMs?: number;
  running: boolean;
  /** Announce 30 and 10 seconds to screen readers. Only for the player's own clock. */
  announce?: boolean;
  label: string;
  placeholder?: string;
};

function format(ms: number, tenths: boolean) {
  if (tenths) {
    const value = Math.max(0, ms) / 1000;
    return `0:0${Math.floor(value)}.${Math.floor((value % 1) * 10)}`;
  }
  const total = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, "0")}`;
}

/**
 * Waiting clocks are plain, the running one is brass. Only the running clock
 * turns orange under 30 seconds and red under 10, where it also shows tenths.
 */
export function Clock({ timeRemainingMs, running, announce = false, label, placeholder = "–:––" }: ClockProps) {
  const [drift, setDrift] = useState<{ base: number; elapsed: number } | null>(null);
  const base = timeRemainingMs ?? 0;
  const shortOnTime = running && base > 0 && base <= 10_000;

  // Under ten seconds the page's quarter-second tick is too coarse for tenths.
  useEffect(() => {
    if (!shortOnTime) return;
    const start = performance.now();
    const id = window.setInterval(() => setDrift({ base, elapsed: performance.now() - start }), 100);
    return () => window.clearInterval(id);
  }, [base, shortOnTime]);

  const shown = drift && drift.base === base && shortOnTime ? Math.max(0, base - drift.elapsed) : base;
  const state =
    typeof timeRemainingMs !== "number"
      ? "idle"
      : running && shown <= 0
        ? "out"
        : running && shown <= 10_000
          ? "critical"
          : running && shown <= 30_000
            ? "low"
            : running
              ? "running"
              : "idle";

  const notice = announce && running ? (shown <= 10_000 ? "10 seconds left" : shown <= 30_000 ? "30 seconds left" : "") : "";

  return (
    <div
      className={clsx(
        "ml-auto min-w-24 shrink-0 rounded-control px-3 py-1.5 text-center text-clock font-semibold tabular-nums transition-colors duration-200",
        state === "idle" && "bg-well text-ink-muted shadow-[0_0_0_1px_var(--sc-line)]",
        state === "running" && "bg-brass text-on-brass shadow-glow-gold",
        state === "low" && "bg-warning text-on-warning",
        (state === "critical" || state === "out") && "bg-danger text-on-danger"
      )}
    >
      <span className="sr-only">{label}: </span>
      {typeof timeRemainingMs === "number" ? format(shown, state === "critical") : placeholder}
      <span className="sr-only" aria-live="polite">
        {notice}
      </span>
    </div>
  );
}
