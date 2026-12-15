"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useMemo, useState } from "react";

import { Button } from "@/components/ui/Button";
import type { AuthResponse } from "@/features/auth/api/auth";
import { AuthModal } from "@/features/auth/components/AuthModal";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { GameModePicker } from "@/features/game/components/setup/GameModePicker";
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
import { createGame, matchmakeGame } from "@/lib/api/games";
import { friendlyError } from "@/lib/friendlyError";
import { markGameMatchmakingSearch, saveGameSession } from "@/lib/storage/gameSession";

type PendingCreateAction = "start" | "friend";

export function NewOnlineGameClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, accessToken, isReady, isAuthenticated, refreshUser } = useAuth();
  const { prepareSounds, playSound } = useGameSounds();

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
  const [isCreating, setIsCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pendingAction, setPendingAction] = useState<PendingCreateAction | null>(null);
  const [activeCreateAction, setActiveCreateAction] =
    useState<PendingCreateAction | null>(null);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  // "Play a friend" from home leads with the private room.
  const friendFirst = searchParams.get("action") === "createInviteRoom";

  const prepareGameAudio = useCallback(() => {
    void prepareSounds(JOIN_PRELOAD_SOUNDS);
  }, [prepareSounds]);

  const createRoomForSession = useCallback(
    async (session: AuthResponse, action: PendingCreateAction) => {
      try {
        setError(null);
        setIsCreating(true);
        setActiveCreateAction(action);
        prepareGameAudio();

        const request = {
          ...toCreateGameRequest(session.user.lastGameSettings),
          initialMinutes: currentTimeControl.minutes,
          incrementSeconds: currentTimeControl.incrementSeconds,
          gameMode: "classical",
        };

        const result =
          action === "start"
            ? await matchmakeGame(session.accessToken, request)
            : await createGame(session.accessToken, request);

        await refreshUser();

        saveGameSession({
          gameId: result.game.id,
          playerId: result.playerId,
          color: result.color,
          playerName: session.user.displayName,
        });

        if (result.game.status === "active") {
          playSound("game-start");
        } else if (action === "start" && result.game.status === "waiting") {
          markGameMatchmakingSearch(result.game.id);
        }

        router.push(`/game/${result.game.id}`);
      } catch (err) {
        setError(friendlyError(err, "The game couldn’t be created. Try again in a moment."));
      } finally {
        setActiveCreateAction(null);
        setIsCreating(false);
      }
    },
    [currentTimeControl, playSound, prepareGameAudio, refreshUser, router]
  );

  const beginCreateFlow = useCallback(
    async (action: PendingCreateAction) => {
      if (!isReady) return;

      if (!isAuthenticated || !user || !accessToken) {
        setError(null);
        setPendingAction(action);
        setIsAuthModalOpen(true);
        return;
      }

      await createRoomForSession({ accessToken, user }, action);
    },
    [accessToken, createRoomForSession, isAuthenticated, isReady, user]
  );

  const handleAuthenticated = useCallback(
    (session: AuthResponse) => {
      const action = pendingAction;

      setIsAuthModalOpen(false);
      setPendingAction(null);

      if (action) {
        void createRoomForSession(session, action);
      }
    },
    [createRoomForSession, pendingAction]
  );

  const findButton = (
    <Button
      key="find"
      variant={friendFirst ? "secondary" : "primary"}
      onClick={() => void beginCreateFlow("start")}
      disabled={!isReady || isCreating}
    >
      {activeCreateAction === "start" ? "Finding an opponent" : "Find an opponent"}
    </Button>
  );
  const friendButton = (
    <Button
      key="friend"
      variant={friendFirst ? "primary" : "secondary"}
      onClick={() => void beginCreateFlow("friend")}
      disabled={!isReady || isCreating}
    >
      {activeCreateAction === "friend" ? "Creating room" : "Create a room for a friend"}
    </Button>
  );

  return (
    <>
      <PlayLayout
        playerName={user?.displayName}
        opponentName={friendFirst ? "Your friend" : "Opponent"}
        clockMs={currentTimeControl.minutes * 60_000}
      >
        <SetupPanelBody
          tab="/play/online/new"
          title={friendFirst ? "Play a friend" : "New game"}
          intro={
            friendFirst
              ? "Pick a time control, then send the link to your friend."
              : `${currentTimeControl.label}, casual. We’ll pair you with someone who wants the same.`
          }
          error={error}
          footer={<div className="grid gap-2">{friendFirst ? [friendButton, findButton] : [findButton, friendButton]}</div>}
        >
          <TimeControlPicker selectedId={currentTimeControl.id} onChange={setSelectedTimeControl} />
          <GameModePicker />
        </SetupPanelBody>
      </PlayLayout>

      <AuthModal
        isOpen={isAuthModalOpen}
        onClose={() => {
          setIsAuthModalOpen(false);
          setPendingAction(null);
        }}
        onAuthenticated={handleAuthenticated}
        reason="Sign in to play online."
      />
    </>
  );
}
