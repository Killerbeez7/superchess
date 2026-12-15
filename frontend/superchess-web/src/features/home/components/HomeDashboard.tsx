"use client";

import Link from "next/link";

import { ButtonLink } from "@/components/ui/Button";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { GameHistoryList } from "@/features/game/components/history/GameHistoryList";
import { useGameHistory } from "@/features/game/hooks/useGameHistory";
import { useGameStats } from "@/features/game/hooks/useGameStats";
import { ONLINE_SETUP_HREF } from "@/features/game/setupRoutes";
import { AmbientBoard } from "@/features/home/components/AmbientBoard";
import { HomeActionGrid } from "@/features/home/components/HomeActionGrid";

function Stats() {
  const { stats, isLoading } = useGameStats();
  const items = [
    ["Games", stats?.games],
    ["Wins", stats?.wins],
    ["Draws", stats?.draws],
    ["Losses", stats?.losses],
  ] as const;

  return (
    <dl className="grid grid-cols-4 gap-2 text-center">
      {items.map(([label, value]) => (
        <div key={label} className="rounded-control bg-surface px-2 py-3">
          <dt className="text-small text-ink-muted">{label}</dt>
          <dd className="mt-0.5 font-display text-title font-semibold tabular-nums">
            {isLoading ? <span className="skeleton mx-auto block h-7 w-6" /> : (value ?? 0)}
          </dd>
        </div>
      ))}
    </dl>
  );
}

export function HomeDashboard() {
  const { user } = useAuth();
  const { games, isLoading, error } = useGameHistory();

  return (
    <main id="main" className="mx-auto grid w-full max-w-6xl gap-x-12 gap-y-10 px-4 py-8 lg:grid-cols-[minmax(0,1fr)_22rem] lg:px-10 lg:py-12">
      <div className="grid content-start gap-10">
        <section aria-labelledby="home-title">
          <h1 id="home-title" className="font-display text-display font-semibold">
            Ready for a game{user ? `, ${user.displayName}` : ""}?
          </h1>
          <div className="mt-6">
            <HomeActionGrid />
          </div>
        </section>

        <section aria-labelledby="recent-title">
          <div className="flex items-baseline justify-between gap-4">
            <h2 id="recent-title" className="font-display text-title font-semibold">
              Recent games
            </h2>
            <Link href="/games" className="font-semibold text-green-ink underline-offset-4 hover:underline">
              All games
            </Link>
          </div>
          <p className="mt-1 text-small text-ink-muted">Online games only. Bot games aren’t saved.</p>
          <div className="mt-4">
            <GameHistoryList
              games={games}
              isLoading={isLoading}
              error={error}
              maxRows={5}
              empty={{
                title: "No games yet",
                text: "Your finished online games will show up here.",
                action: (
                  <ButtonLink href={ONLINE_SETUP_HREF} variant="secondary">
                    Find an opponent
                  </ButtonLink>
                ),
              }}
            />
          </div>
        </section>
      </div>

      <aside className="grid content-start gap-6" aria-label="Your record">
        <div className="hidden lg:block">
          <AmbientBoard />
        </div>
        <section aria-labelledby="stats-title">
          <h2 id="stats-title" className="mb-3 font-display text-title font-semibold">
            Your record
          </h2>
          <Stats />
        </section>
      </aside>
    </main>
  );
}
