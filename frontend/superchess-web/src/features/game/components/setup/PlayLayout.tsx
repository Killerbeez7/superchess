import Link from "next/link";
import type { ReactNode } from "react";
import clsx from "clsx";

import { ChessBoard } from "@/features/game/components/board/ChessBoard";
import { GamePlayerBar } from "@/features/game/components/GamePlayerBar";
import { Panel } from "@/features/game/components/room/GameRoomShell";
import type { PieceColor } from "@/types/game";
import { createStartPosition } from "@/utils/board/position";

const START = createStartPosition();

type PlayLayoutProps = {
  playerName?: string;
  opponentName: string;
  playerColor?: PieceColor;
  clockMs?: number;
  children: ReactNode;
};

/** A preview of the game being set up beside the setup panel. Phones show the panel only. */
export function PlayLayout({ playerName, opponentName, playerColor = "white", clockMs, children }: PlayLayoutProps) {
  const opponentColor: PieceColor = playerColor === "white" ? "black" : "white";

  return (
    <main id="main" className="game-layout" data-preview="">
      <div data-area="opp">
        <GamePlayerBar name={opponentName} color={opponentColor} timeRemainingMs={clockMs} isActive={false} />
      </div>
      <div data-area="board">
        <ChessBoard position={START} perspective={playerColor} label="Starting position" />
      </div>
      <div data-area="you">
        <GamePlayerBar name={playerName?.trim() || "You"} color={playerColor} timeRemainingMs={clockMs} isActive={false} />
      </div>
      <div data-area="panel">
        <Panel>{children}</Panel>
      </div>
    </main>
  );
}

const TABS = [
  { href: "/play/online/new", label: "New game" },
  { href: "/play/ai", label: "Bot" },
  { href: "/play", label: "Lobby" },
];

export function PlayTabs({ current }: { current: string }) {
  return (
    <nav aria-label="Play" className="grid grid-cols-3 border-b border-line">
      {TABS.map((tab) => (
        <Link
          key={tab.href}
          href={tab.href}
          aria-current={tab.href === current ? "page" : undefined}
          className={clsx(
            "press relative grid min-h-11 place-items-center px-2 text-center text-small font-bold tracking-[0.14em] uppercase transition-colors duration-150",
            "after:absolute after:inset-x-3 after:-bottom-px after:h-0.5 after:rounded-full after:transition-colors after:duration-200",
            tab.href === current ? "text-brass-ink after:bg-brass" : "text-ink-muted hover:text-ink after:bg-transparent"
          )}
        >
          {tab.label}
        </Link>
      ))}
    </nav>
  );
}

type SetupPanelBodyProps = {
  tab: string;
  title: string;
  intro?: string;
  children: ReactNode;
  footer?: ReactNode;
  error?: string | null;
};

export function SetupPanelBody({ tab, title, intro, children, footer, error }: SetupPanelBodyProps) {
  return (
    <>
      <div className="min-h-0 flex-1 overflow-y-auto px-4 pt-4 pb-6 wide:px-6 wide:pt-5">
        <PlayTabs current={tab} />
        <h1 className="mt-6 font-display text-heading font-semibold">{title}</h1>
        {intro ? <p className="mt-1 text-ink-muted">{intro}</p> : null}
        <div className="mt-6 grid gap-7">{children}</div>
      </div>
      {footer || error ? (
        <div className="sticky bottom-0 grid shrink-0 gap-3 border-t border-line bg-surface p-4 pb-[max(1rem,env(safe-area-inset-bottom))] wide:static wide:px-6">
          {error ? (
            <p role="alert" className="rounded-control bg-danger-soft px-3.5 py-2.5 text-small">
              {error}
            </p>
          ) : null}
          {footer}
        </div>
      ) : null}
    </>
  );
}
