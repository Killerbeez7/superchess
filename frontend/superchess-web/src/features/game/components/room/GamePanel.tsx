"use client";

import type { ReactNode } from "react";
import clsx from "clsx";

import type { NotatedMove } from "@/utils/board/notation";

import { MoveList } from "../history/MoveList";
import { Panel } from "./GameRoomShell";

export type GameStatusLine = {
  title: string;
  line?: string;
  tone?: "default" | "danger" | "good";
};

type GamePanelProps = {
  status: GameStatusLine;
  statusActions?: ReactNode;
  moves: NotatedMove[];
  viewing: number | null;
  canReview: boolean;
  onView: (index: number | null) => void;
  actions: ReactNode;
  reconnecting?: boolean;
};

function Arrow({ flip = false }: { flip?: boolean }) {
  return (
    <svg viewBox="0 0 20 20" className={clsx("size-5", flip && "rotate-180")} aria-hidden>
      <path d="M12.5 4.5L7 10l5.5 5.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** Status first, then moves, then actions. On phones the moves become a strip above the status. */
export function GamePanel({ status, statusActions, moves, viewing, canReview, onView, actions, reconnecting = false }: GamePanelProps) {
  const last = moves.length - 1;
  const current = viewing ?? last;
  const step = (to: number) => onView(to >= last ? null : Math.max(0, to));

  return (
    <Panel>
      <div className="sc-engraved relative order-2 shrink-0 px-4 py-4 wide:order-none wide:px-6 wide:pt-5 wide:pb-5">
        <div key={`${status.title}|${status.line}`} className="rise">
          <h1
            className={clsx(
              "font-display text-title font-semibold wide:text-heading",
              status.tone === "danger" && "text-danger-ink",
              status.tone === "good" && "text-brass-ink"
            )}
          >
            {status.title}
          </h1>
          {status.line ? <p className="mt-1 text-ink-muted">{status.line}</p> : null}
        </div>
        {reconnecting ? (
          <p role="status" className="mt-3 inline-flex items-center gap-2 rounded-full bg-raised px-3 py-1 text-small font-semibold">
            <span aria-hidden className="size-2 animate-pulse rounded-full bg-warning" />
            Reconnecting. Moves will appear when you’re back.
          </p>
        ) : null}
        {statusActions ? <div className="mt-4 flex flex-wrap gap-2">{statusActions}</div> : null}
      </div>

      {/* Moves: a strip on phones, a list beside the board. */}
      <div className="order-1 shrink-0 border-b border-line wide:hidden">
        <MoveList moves={moves} viewing={viewing} onSelect={canReview ? (i) => step(i) : undefined} strip />
      </div>
      <div className="hidden min-h-0 flex-1 flex-col wide:flex">
        <p className="sc-eyebrow px-6 pt-4 pb-1" aria-hidden>
          Moves
        </p>
        <MoveList moves={moves} viewing={viewing} onSelect={canReview ? (i) => step(i) : undefined} />
      </div>

      {canReview && moves.length > 0 ? (
        <div className="order-3 flex shrink-0 items-center gap-1 border-t border-line px-3 py-2 wide:order-none">
          <button
            type="button"
            aria-label="Previous move"
            disabled={current <= 0}
            onClick={() => step(current - 1)}
            className="press grid size-11 place-items-center rounded-control text-ink-muted hover:bg-raised hover:text-ink disabled:opacity-40"
          >
            <Arrow />
          </button>
          <button
            type="button"
            aria-label="Next move"
            disabled={viewing === null}
            onClick={() => step(current + 1)}
            className="press grid size-11 place-items-center rounded-control text-ink-muted hover:bg-raised hover:text-ink disabled:opacity-40"
          >
            <Arrow flip />
          </button>
          <p className="ml-1 text-small text-ink-muted" aria-live="polite">
            {viewing === null ? "Live position" : `Move ${current + 1} of ${moves.length}`}
          </p>
          {viewing !== null ? (
            <button
              type="button"
              onClick={() => onView(null)}
              className="press ml-auto min-h-10 pointer-coarse:min-h-11 rounded-control px-3 font-semibold text-green-ink hover:bg-raised"
            >
              Back to live
            </button>
          ) : null}
        </div>
      ) : null}

      <div className="order-4 mt-auto flex shrink-0 flex-wrap gap-2 border-t border-line p-3 wide:order-none [&>*]:basis-auto">{actions}</div>
    </Panel>
  );
}
