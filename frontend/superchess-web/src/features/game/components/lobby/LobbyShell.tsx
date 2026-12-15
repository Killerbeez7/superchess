import type { ReactNode } from "react";

import { PlayLayout } from "@/features/game/components/setup/PlayLayout";

type LobbyShellProps = {
  children: ReactNode;
  playerName?: string;
};

export function LobbyShell({ children, playerName }: LobbyShellProps) {
  return (
    <PlayLayout playerName={playerName} opponentName="Open seat">
      {children}
    </PlayLayout>
  );
}
