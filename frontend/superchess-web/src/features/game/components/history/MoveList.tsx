"use client";

import { useEffect, useRef } from "react";
import clsx from "clsx";

import type { NotatedMove } from "@/utils/board/notation";

type MoveListProps = {
  moves: NotatedMove[];
  /** Index of the move on the board, or null for the live position. */
  viewing: number | null;
  onSelect?: (index: number) => void;
  /** A sideways strip, for phones. */
  strip?: boolean;
  emptyText?: string;
};

/** Standard notation in numbered pairs. Scrolls to the newest move. */
export function MoveList({ moves, viewing, onSelect, strip = false, emptyText = "Moves appear here." }: MoveListProps) {
  const listRef = useRef<HTMLOListElement>(null);
  const current = viewing ?? moves.length - 1;

  useEffect(() => {
    const list = listRef.current;
    const active = list?.querySelector<HTMLElement>("[aria-current='true']");
    if (!list || !active) return;
    if (strip) list.scrollTo({ left: active.offsetLeft - list.clientWidth / 2, behavior: "smooth" });
    else active.scrollIntoView({ block: "nearest" });
  }, [current, moves.length, strip]);

  if (moves.length === 0) {
    return <p className={clsx("text-ink-faint", strip ? "px-4 py-3.5" : "px-6 py-4")}>{emptyText}</p>;
  }

  const rows: { number: number; white?: [NotatedMove, number]; black?: [NotatedMove, number] }[] = [];
  moves.forEach((move, index) => {
    const number = Math.floor(index / 2) + 1;
    const row = (rows[number - 1] ??= { number });
    if (move.color === "white" && !row.white) row.white = [move, index];
    else row.black = [move, index];
  });

  const cell = (entry?: [NotatedMove, number]) =>
    entry ? (
      <button
        type="button"
        aria-current={entry[1] === current ? "true" : undefined}
        aria-label={`${entry[0].color === "white" ? "White" : "Black"}: ${entry[0].spoken}`}
        onClick={() => onSelect?.(entry[1])}
        className={clsx(
          "rise min-h-9 pointer-coarse:min-h-11 justify-self-start rounded-control px-3 font-medium whitespace-nowrap transition-colors duration-150",
          entry[1] === current ? "bg-brass-soft font-semibold" : "hover:bg-raised"
        )}
      >
        {entry[0].san}
      </button>
    ) : (
      <span />
    );

  return (
    <ol
      ref={listRef}
      aria-label="Moves"
      className={clsx(
        strip
          ? "flex items-center gap-1 overflow-x-auto px-3 py-2 [scrollbar-width:none]"
          : "grid content-start overflow-y-auto px-3 py-2"
      )}
    >
      {rows.map((row) => (
        <li
          key={row.number}
          className={clsx(strip ? "flex shrink-0 items-center" : "grid grid-cols-[2.5rem_1fr_1fr] items-center")}
        >
          <span className={clsx("text-ink-faint tabular-nums", strip ? "pr-0.5 pl-2" : "pl-3")}>{row.number}</span>
          {cell(row.white)}
          {cell(row.black)}
        </li>
      ))}
    </ol>
  );
}
