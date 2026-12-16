"use client";

import Link from "next/link";
import { useCallback, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import clsx from "clsx";

import type { AuthResponse } from "@/features/auth/api/auth";
import { AuthModal } from "@/features/auth/components/AuthModal";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { FRIEND_ONLINE_SETUP_HREF, PLAY_AI_SETUP_HREF } from "@/features/game/setupRoutes";
import {
  DEFAULT_GAME_SETTINGS,
  formatGameSetupSummary,
  toCreateGameRequest,
} from "@/features/game/setupPreferences";
import { useGameSounds } from "@/features/game/sounds/GameSoundProvider";
import { JOIN_PRELOAD_SOUNDS } from "@/features/game/sounds/gameSounds";
import { matchmakeGame } from "@/lib/api/games";
import { friendlyError } from "@/lib/friendlyError";
import { markGameMatchmakingSearch, saveGameSession } from "@/lib/storage/gameSession";

const tileClass = (primary: boolean) =>
  clsx(
    "press block rounded-panel px-6 pt-5 pb-6 text-left transition-[background-color,box-shadow] duration-200",
    primary
      ? "bg-green text-on-green shadow-glow-green hover:bg-green-hover"
      : "sc-stone hover:bg-raised hover:shadow-glow-gold"
  );

function TileText({ title, text, primary = false }: { title: ReactNode; text: string; primary?: boolean }) {
  return (
    <>
      <span className="block font-display text-title font-semibold">{title}</span>
      <span className={clsx("mt-1 block", primary ? "text-on-green/80" : "text-ink-muted")}>{text}</span>
    </>
  );
}

export function HomeActionGrid() {
  const router = useRouter();
  const { user, accessToken, isReady, isAuthenticated } = useAuth();
  const { prepareSounds, playSound } = useGameSounds();
  const [isCreatingQuickGame, setIsCreatingQuickGame] = useState(false);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const quickPlaySettings = user?.lastGameSettings ?? DEFAULT_GAME_SETTINGS;
  const quickPlayDescription = formatGameSetupSummary(quickPlaySettings);

  const prepareGameAudio = useCallback(() => {
    void prepareSounds(JOIN_PRELOAD_SOUNDS);
  }, [prepareSounds]);

  const startQuickGameForSession = useCallback(
    async (session: AuthResponse) => {
      try {
        setError(null);
        setIsCreatingQuickGame(true);
        prepareGameAudio();

        const result = await matchmakeGame(
          session.accessToken,
          toCreateGameRequest(session.user.lastGameSettings)
        );

        saveGameSession({
          gameId: result.game.id,
          playerId: result.playerId,
          color: result.color,
          playerName: session.user.displayName,
        });

        if (result.game.status === "active") {
          playSound("game-start");
        } else if (result.game.status === "waiting") {
          markGameMatchmakingSearch(result.game.id);
        }

        router.push(`/game/${result.game.id}`);
      } catch (err) {
        setError(friendlyError(err, "Couldn’t start a game. Try again in a moment."));
      } finally {
        setIsCreatingQuickGame(false);
      }
    },
    [playSound, prepareGameAudio, router]
  );

  const handleQuickPlay = useCallback(() => {
    if (!isReady || isCreatingQuickGame) return;

    if (!isAuthenticated || !user || !accessToken) {
      setError(null);
      setIsAuthModalOpen(true);
      return;
    }

    void startQuickGameForSession({ accessToken, user });
  }, [
    accessToken,
    isAuthenticated,
    isCreatingQuickGame,
    isReady,
    startQuickGameForSession,
    user,
  ]);

  const handleAuthenticated = useCallback(
    (session: AuthResponse) => {
      setIsAuthModalOpen(false);
      void startQuickGameForSession(session);
    },
    [startQuickGameForSession]
  );

  return (
    <>
      <div className="grid gap-3 sm:grid-cols-3">
        <button
          type="button"
          onClick={handleQuickPlay}
          disabled={isCreatingQuickGame}
          aria-busy={isCreatingQuickGame}
          className={clsx(tileClass(true), "disabled:cursor-wait")}
        >
          <TileText
            primary
            title={isCreatingQuickGame ? "Finding a game" : "Quick match"}
            text={quickPlayDescription.replaceAll(" · ", ", ")}
          />
        </button>
        <Link href={FRIEND_ONLINE_SETUP_HREF} className={tileClass(false)}>
          <TileText title="Play a friend" text="Send a private link" />
        </Link>
        <Link href={PLAY_AI_SETUP_HREF} className={tileClass(false)}>
          <TileText title="Play the bot" text="Three levels, either colour" />
        </Link>
      </div>

      {error ? (
        <p role="alert" className="mt-3 rounded-control bg-danger-soft px-4 py-3 text-small">
          {error}
        </p>
      ) : null}

      <AuthModal
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
        onAuthenticated={handleAuthenticated}
        reason="Sign in to start a quick game."
      />
    </>
  );
}
