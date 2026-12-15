"use client";

import { ChoiceGroup } from "@/components/ui/fields";
import type { PieceColor } from "@/types/game";

export type BotLevel = 1 | 2 | 3;

type BotGameOptionsProps = {
  playerColor: PieceColor;
  botLevel: BotLevel;
  onPlayerColorChange: (color: PieceColor) => void;
  onBotLevelChange: (level: BotLevel) => void;
};

export function BotGameOptions({ playerColor, botLevel, onPlayerColorChange, onBotLevelChange }: BotGameOptionsProps) {
  return (
    <>
      <ChoiceGroup
        legend="Play as"
        columns={2}
        value={playerColor}
        onChange={onPlayerColorChange}
        choices={[
          { value: "white", label: "White", description: "You move first" },
          { value: "black", label: "Black", description: "The bot moves first" },
        ]}
      />
      <ChoiceGroup
        legend="Bot strength"
        value={String(botLevel) as "1" | "2" | "3"}
        onChange={(value) => onBotLevelChange(Number(value) as BotLevel)}
        choices={[
          { value: "1", label: "Level 1", description: "Knows the basics, misses tactics" },
          { value: "2", label: "Level 2", description: "Looks one reply ahead" },
          { value: "3", label: "Level 3", description: "Also protects its loose pieces" },
        ]}
      />
    </>
  );
}
