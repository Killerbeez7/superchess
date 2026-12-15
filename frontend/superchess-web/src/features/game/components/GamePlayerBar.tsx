import type { ReactNode } from "react";
import clsx from "clsx";

import type { PieceColor } from "@/types/game";

import { Clock } from "./Clock";

type GamePlayerBarProps = {
  name: string;
  color: PieceColor;
  detail?: string;
  timer?: string;
  timeRemainingMs?: number;
  isActive: boolean;
  isYou?: boolean;
  action?: ReactNode;
  /** Plays a short entrance when the game starts. */
  entering?: boolean;
  className?: string;
};

export function GamePlayerBar({
  name,
  color,
  detail,
  timeRemainingMs,
  isActive,
  isYou = false,
  action,
  entering = false,
  className,
}: GamePlayerBarProps) {
  return (
    <section
      aria-label={`${name}, ${color}`}
      className={clsx("flex min-h-12 w-full items-center gap-3", entering && "page-enter", className)}
    >
      <span
        aria-hidden
        className={clsx(
          "grid size-10 shrink-0 place-items-center rounded-full font-display text-lead font-bold transition-shadow duration-300",
          color === "white" ? "bg-side-white text-[oklch(0.25_0.015_60)]" : "bg-side-black text-side-white",
          isActive ? "shadow-glow-gold" : "shadow-[0_0_0_1px_var(--sc-line-control)]"
        )}
      >
        {name.trim().charAt(0).toUpperCase() || "?"}
      </span>
      <div className="min-w-0">
        <p className="truncate text-lead leading-6 font-semibold">{name}</p>
        <p className="truncate text-small text-ink-muted">{detail ?? (color === "white" ? "White" : "Black")}</p>
      </div>
      {action}
      <Clock
        timeRemainingMs={timeRemainingMs}
        running={isActive}
        announce={isYou}
        label={`${name}'s clock`}
      />
    </section>
  );
}
