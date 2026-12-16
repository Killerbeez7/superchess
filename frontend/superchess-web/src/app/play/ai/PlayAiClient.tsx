"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useMemo, useState } from "react";

import { Button } from "@/components/ui/Button";
import { ChoiceGroup } from "@/components/ui/fields";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { BotGameOptions, type BotLevel } from "@/features/game/components/setup/BotGameOptions";
import { PlayLayout, SetupPanelBody } from "@/features/game/components/setup/PlayLayout";
import {
  TimeControlPicker,
  findTimeControlFromGameSettings,
  findTimeControlFromSetupParams,
  hasTimeControlSetupParams,
  type TimeControl,
} from "@/features/game/components/setup/TimeControlPicker";
import { useGameSounds } from "@/features/game/sounds/GameSoundProvider";
import { JOIN_PRELOAD_SOUNDS } from "@/features/game/sounds/gameSounds";
import { clearOfflineGame } from "@/features/offline/useOfflineGame";
import type { PieceColor } from "@/types/game";

type Opponent = "bot" | "human";

/** Sets up a game that runs in this browser: against the bot, or two people on one device. No account needed. */
export function PlayAiClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user } = useAuth();
  const { prepareSounds } = useGameSounds();

  const routeTimeControl = useMemo(() => findTimeControlFromSetupParams(searchParams), [searchParams]);
  const hasRouteTimeControl = useMemo(() => hasTimeControlSetupParams(searchParams), [searchParams]);
  const preferredTimeControl = hasRouteTimeControl
    ? routeTimeControl
    : findTimeControlFromGameSettings(user?.lastGameSettings);

  const [selectedTimeControl, setSelectedTimeControl] = useState<TimeControl | null>(null);
  const currentTimeControl = selectedTimeControl ?? preferredTimeControl;
  const [opponent, setOpponent] = useState<Opponent>(searchParams.get("opponent") === "human" ? "human" : "bot");
  const [playerColor, setPlayerColor] = useState<PieceColor>("white");
  const [botLevel, setBotLevel] = useState<BotLevel>(3);

  const start = useCallback(() => {
    void prepareSounds(JOIN_PRELOAD_SOUNDS);
    clearOfflineGame();
    const params = new URLSearchParams({
      opponent,
      min: String(currentTimeControl.minutes),
      inc: String(currentTimeControl.incrementSeconds),
    });
    if (opponent === "bot") {
      params.set("level", String(botLevel));
      params.set("color", playerColor);
    }
    router.push(`/play/local?${params}`);
  }, [botLevel, currentTimeControl, opponent, playerColor, prepareSounds, router]);

  const vsBot = opponent === "bot";

  return (
    <PlayLayout
      playerName={vsBot ? user?.displayName : "White"}
      opponentName={vsBot ? `SuperChess Bot, level ${botLevel}` : "Black"}
      playerColor={vsBot ? playerColor : "white"}
      clockMs={currentTimeControl.minutes * 60_000}
    >
      <SetupPanelBody
        tab="/play/ai"
        title={vsBot ? "Play the bot" : "Play someone here"}
        intro="Runs in your browser, so no account is needed. These games aren’t saved to your history."
        footer={
          <Button variant="primary" onClick={start}>
            {`Start ${currentTimeControl.label} game`}
          </Button>
        }
      >
        <ChoiceGroup
          legend="Opponent"
          columns={2}
          value={opponent}
          onChange={setOpponent}
          choices={[
            { value: "bot", label: "The bot", description: "Three levels" },
            { value: "human", label: "A friend", description: "Share this device" },
          ]}
        />
        {vsBot ? (
          <BotGameOptions
            playerColor={playerColor}
            botLevel={botLevel}
            onPlayerColorChange={setPlayerColor}
            onBotLevelChange={setBotLevel}
          />
        ) : null}
        <TimeControlPicker selectedId={currentTimeControl.id} onChange={setSelectedTimeControl} />
      </SetupPanelBody>
    </PlayLayout>
  );
}
