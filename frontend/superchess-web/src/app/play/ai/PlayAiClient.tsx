"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useMemo, useState } from "react";

import { Button } from "@/components/ui/Button";
import type { AuthResponse } from "@/features/auth/api/auth";
import { AuthModal } from "@/features/auth/components/AuthModal";
import { useAuth } from "@/features/auth/hooks/useAuth";
import {
  BotGameOptions,
  type BotLevel,
} from "@/features/game/components/setup/BotGameOptions";
import { PlayLayout, SetupPanelBody } from "@/features/game/components/setup/PlayLayout";
import {
  TimeControlPicker,
  findTimeControlFromGameSettings,
  findTimeControlFromSetupParams,
  hasTimeControlSetupParams,
  type TimeControl,
} from "@/features/game/components/setup/TimeControlPicker";
import { toCreateGameRequest } from "@/features/game/setupPreferences";
import { useGameSounds } from "@/features/game/sounds/GameSoundProvider";
import { JOIN_PRELOAD_SOUNDS } from "@/features/game/sounds/gameSounds";
import { createAiGame } from "@/lib/api/games";
import { friendlyError } from "@/lib/friendlyError";
import { saveGameSession } from "@/lib/storage/gameSession";
import type { PieceColor } from "@/types/game";

export function PlayAiClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, accessToken, isReady, isAuthenticated, refreshUser } = useAuth();
  const { prepareSounds } = useGameSounds();

  const routeTimeControl = useMemo(
    () => findTimeControlFromSetupParams(searchParams),
    [searchParams]
  );
  const hasRouteTimeControl = useMemo(
    () => hasTimeControlSetupParams(searchParams),
    [searchParams]
  );
  const preferredTimeControl = hasRouteTimeControl
    ? routeTimeControl
    : findTimeControlFromGameSettings(user?.lastGameSettings);

  const [selectedTimeControl, setSelectedTimeControl] = useState<TimeControl | null>(
    null
  );
  const currentTimeControl = selectedTimeControl ?? preferredTimeControl;
  const [playerColor, setPlayerColor] = useState<PieceColor>("white");
  const [botLevel, setBotLevel] = useState<BotLevel>(3);
  const [isCreating, setIsCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [shouldStartAfterAuth, setShouldStartAfterAuth] = useState(false);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);

  const prepareGameAudio = useCallback(() => {
    void prepareSounds(JOIN_PRELOAD_SOUNDS);
  }, [prepareSounds]);

  const createRoomForSession = useCallback(
    async (session: AuthResponse) => {
      try {
        setError(null);
        setIsCreating(true);
        prepareGameAudio();

        const result = await createAiGame(session.accessToken, {
          ...toCreateGameRequest(session.user.lastGameSettings),
          initialMinutes: currentTimeControl.minutes,
          incrementSeconds: currentTimeControl.incrementSeconds,
          gameMode: "classical",
          botLevel,
          playerColor,
        });

        await refreshUser();

        saveGameSession({
          gameId: result.game.id,
          playerId: result.playerId,
          color: result.color,
          playerName: session.user.displayName,
        });

        router.push(`/game/${result.game.id}`);
      } catch (err) {
        setError(friendlyError(err, "The game couldn’t start. Try again in a moment."));
      } finally {
        setIsCreating(false);
      }
    },
    [botLevel, currentTimeControl, playerColor, prepareGameAudio, refreshUser, router]
  );

  const beginCreateFlow = useCallback(
    async () => {
      if (!isReady) return;

      if (!isAuthenticated || !user || !accessToken) {
        setError(null);
        setShouldStartAfterAuth(true);
        setIsAuthModalOpen(true);
        return;
      }

      await createRoomForSession({ accessToken, user });
    },
    [accessToken, createRoomForSession, isAuthenticated, isReady, user]
  );

  const handleAuthenticated = useCallback(
    (session: AuthResponse) => {
      const shouldStart = shouldStartAfterAuth;

      setIsAuthModalOpen(false);
      setShouldStartAfterAuth(false);

      if (shouldStart) {
        void createRoomForSession(session);
      }
    },
    [createRoomForSession, shouldStartAfterAuth]
  );

  return (
    <>
      <PlayLayout
        playerName={user?.displayName}
        opponentName={`SuperChess Bot, level ${botLevel}`}
        playerColor={playerColor}
        clockMs={currentTimeControl.minutes * 60_000}
      >
        <SetupPanelBody
          tab="/play/ai"
          title="Play the bot"
          intro="Practise against the computer. Bot games aren’t added to your history."
          error={error}
          footer={
            <Button variant="primary" onClick={() => void beginCreateFlow()} disabled={!isReady || isCreating}>
              {isCreating ? "Starting game" : `Start ${currentTimeControl.label} game`}
            </Button>
          }
        >
          <BotGameOptions
            playerColor={playerColor}
            botLevel={botLevel}
            onPlayerColorChange={setPlayerColor}
            onBotLevelChange={setBotLevel}
          />
          <TimeControlPicker selectedId={currentTimeControl.id} onChange={setSelectedTimeControl} />
        </SetupPanelBody>
      </PlayLayout>

      <AuthModal
        isOpen={isAuthModalOpen}
        onClose={() => {
          setIsAuthModalOpen(false);
          setShouldStartAfterAuth(false);
        }}
        onAuthenticated={handleAuthenticated}
        reason="Sign in to play the bot."
      />
    </>
  );
}
