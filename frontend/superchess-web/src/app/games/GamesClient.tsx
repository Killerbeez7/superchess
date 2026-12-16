"use client";

import { Button, ButtonLink } from "@/components/ui/Button";
import { useShellDialogs } from "@/components/app-shell/ShellDialogs";
import { GameHistoryList } from "@/features/game/components/history/GameHistoryList";
import { useGameHistory } from "@/features/game/hooks/useGameHistory";
import { ONLINE_SETUP_HREF } from "@/features/game/setupRoutes";

export function GamesClient() {
  const { games, isAuthenticated, isLoading, error, refresh } = useGameHistory();
  const { openAccount } = useShellDialogs();

  return (
    <main id="main" className="mx-auto w-full max-w-3xl px-4 py-8 lg:px-10 lg:py-12">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="sc-on-scene">
          <p className="sc-eyebrow">Your record</p>
          <h1 className="mt-2 font-display text-display font-semibold">Your games</h1>
          <p className="mt-1 text-ink-muted">Your last 30 finished online games. Open one to replay it.</p>
        </div>
        {isAuthenticated ? (
          <Button variant="quiet" onClick={() => void refresh()} disabled={isLoading}>
            Refresh
          </Button>
        ) : null}
      </div>

      <div className="sc-stone mt-8 rounded-panel p-5 lg:p-6">
        <GameHistoryList
          games={games}
          isLoading={isLoading}
          error={error}
          empty={
            isAuthenticated
              ? {
                  title: "No games yet",
                  text: "Finish an online game and it shows up here. Bot games aren’t saved.",
                  action: (
                    <ButtonLink href={ONLINE_SETUP_HREF} variant="primary">
                      Find an opponent
                    </ButtonLink>
                  ),
                }
              : {
                  title: "Sign in to see your games",
                  text: "Your games are saved to your account.",
                  action: (
                    <Button variant="primary" onClick={openAccount}>
                      Sign in
                    </Button>
                  ),
                }
          }
        />
      </div>
    </main>
  );
}
