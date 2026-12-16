"use client";

import dynamic from "next/dynamic";
import { useSearchParams } from "next/navigation";
import { useMemo } from "react";

import type { BotLevel } from "@/features/offline/bot";
import type { OfflineSettings } from "@/features/offline/useOfflineGame";

// The game lives in this tab's storage and clock, so it renders in the browser only.
const OfflineGame = dynamic(() => import("@/features/offline/OfflineGame").then((m) => m.OfflineGame), {
  ssr: false,
  loading: () => (
    <main id="main" aria-label="Loading" className="game-layout">
      <div data-area="board">
        <div className="skeleton aspect-square w-full rounded-panel" />
      </div>
    </main>
  ),
});

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

/** Reads the game from the address: /play/local?opponent=bot&level=3&color=white&min=5&inc=0 */
export function settingsFromParams(params: URLSearchParams): OfflineSettings {
  const minutes = Number(params.get("min"));
  const increment = Number(params.get("inc"));
  const level = Number(params.get("level"));
  return {
    opponent: params.get("opponent") === "human" ? "human" : "bot",
    level: (level === 1 || level === 2 ? level : 3) as BotLevel,
    color: params.get("color") === "black" ? "black" : "white",
    initialMs: clamp(Number.isFinite(minutes) && minutes > 0 ? minutes : 5, 1, 60) * 60_000,
    incrementMs: clamp(Number.isFinite(increment) ? increment : 0, 0, 60) * 1000,
  };
}

export function LocalGameClient() {
  const params = useSearchParams();
  const settings = useMemo(() => settingsFromParams(new URLSearchParams(params.toString())), [params]);
  return <OfflineGame key={JSON.stringify(settings)} settings={settings} />;
}
