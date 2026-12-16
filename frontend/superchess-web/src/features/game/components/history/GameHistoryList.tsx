import Link from "next/link";
import type { ReactNode } from "react";
import clsx from "clsx";

import { EmptyState } from "@/components/ui/EmptyState";
import { friendlyError } from "@/lib/friendlyError";
import type { GameHistoryResponse } from "@/types/game";

type GameHistoryListProps = {
  games: GameHistoryResponse[];
  isLoading?: boolean;
  error?: string | null;
  maxRows?: number;
  empty: { title: string; text: string; action?: ReactNode };
};

const RESULT: Record<string, { label: string; className: string }> = {
  win: { label: "Won", className: "bg-brass-soft text-brass-ink" },
  loss: { label: "Lost", className: "bg-danger-soft text-danger-ink" },
  draw: { label: "Draw", className: "bg-raised text-ink-muted" },
};

const REASON: Record<string, string> = { checkmate: "checkmate", stalemate: "stalemate", timeout: "on time" };

function timeControl(game: GameHistoryResponse) {
  const minutes = Math.round(game.initialClockMs / 60_000);
  const increment = Math.round(game.incrementMs / 1000);
  return increment ? `${minutes}+${increment}` : `${minutes} min`;
}

function formatDate(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric" }).format(date);
}

export function GameHistoryList({ games, isLoading = false, error, maxRows, empty }: GameHistoryListProps) {
  if (isLoading) {
    return (
      <ul className="grid gap-4 py-2" aria-label="Loading games">
        {[0, 1, 2].map((row) => (
          <li key={row} className="flex items-center gap-4">
            <div className="skeleton h-7 w-14" />
            <div className="grid flex-1 gap-2">
              <div className="skeleton h-4 w-40" />
              <div className="skeleton h-3 w-28" />
            </div>
          </li>
        ))}
      </ul>
    );
  }

  if (error) {
    return (
      <EmptyState art="offline" title="Couldn’t load your games" compact>
        {friendlyError(error, "Check your connection and try again.")}
      </EmptyState>
    );
  }

  if (games.length === 0) {
    return (
      <EmptyState art="no-games" title={empty.title} action={empty.action} compact>
        {empty.text}
      </EmptyState>
    );
  }

  const rows = typeof maxRows === "number" ? games.slice(0, maxRows) : games;

  return (
    <ul className="divide-y divide-line">
      {rows.map((game) => {
        const result = RESULT[game.result] ?? { label: game.result, className: "bg-raised text-ink-muted" };
        return (
          <li key={game.id}>
            <Link
              href={`/game/${game.id}`}
              className="press -mx-3 flex items-center gap-4 rounded-control px-3 py-3 hover:bg-raised"
            >
              <span className={clsx("w-14 shrink-0 rounded-full py-1 text-center text-small font-semibold", result.className)}>
                {result.label}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate font-semibold">vs {game.opponentName}</span>
                <span className="block truncate text-small text-ink-muted">
                  {[
                    timeControl(game),
                    game.endReason ? REASON[game.endReason] : null,
                    `${game.moveCount} moves`,
                    game.playerColor === "white" ? "as White" : "as Black",
                  ]
                    .filter(Boolean)
                    .join(", ")}
                </span>
              </span>
              <time dateTime={game.updatedAtUtc} className="shrink-0 text-small text-ink-muted">
                {formatDate(game.updatedAtUtc)}
              </time>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
