import type { ReactNode } from "react";

type GameLayoutProps = {
  top: ReactNode;
  board: ReactNode;
  bottom: ReactNode;
  panel: ReactNode;
  label?: string;
};

/** Opponent, board, you and a panel, arranged for the screen. See .game-layout in globals.css. */
export function GameLayout({ top, board, bottom, panel, label }: GameLayoutProps) {
  return (
    <main id="main" aria-label={label} className="game-layout">
      <div data-area="opp">{top}</div>
      <div data-area="board">{board}</div>
      <div data-area="you">{bottom}</div>
      <div data-area="panel">{panel}</div>
    </main>
  );
}

export function Panel({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <section className={`flex min-h-0 flex-col overflow-hidden rounded-panel bg-surface ${className}`}>
      {children}
    </section>
  );
}
