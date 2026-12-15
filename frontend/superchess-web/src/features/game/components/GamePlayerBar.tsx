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
          "h-8 w-3 shrink-0 rounded-[4px] border border-line-control",
          color === "white" ? "bg-side-white" : "bg-side-black"
        )}
      />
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
