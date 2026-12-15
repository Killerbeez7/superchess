"use client";

import type { SubmitEvent } from "react";

import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { TextField } from "@/components/ui/fields";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { SetupPanelBody } from "@/features/game/components/setup/PlayLayout";
import { formatGameSetupSummary } from "@/features/game/setupPreferences";
import { friendlyError } from "@/lib/friendlyError";
import type { GameResponse } from "@/types/game";

import { OpenRoomRow } from "./OpenRoomRow";

type LobbyPanelProps = {
  isIdentityReady: boolean;
  joinGameId: string;
  waitingGames: GameResponse[];
  isLoadingGames: boolean;
  isCreatingGame: boolean;
  isJoiningGame: boolean;
  isRealtimeConnected: boolean;
  error: string | null;
  onCreateGame: () => void | Promise<void>;
  onJoinGame: (event: SubmitEvent<HTMLFormElement>) => void | Promise<void>;
  onJoinGameIdChange: (value: string) => void;
  onJoinExistingGame: (gameId: string) => void;
  onOpenRoom: (gameId: string) => void;
  onRefreshGames: () => void | Promise<void>;
};

/** Accepts a pasted invite link as well as a bare code. */
function codeFrom(value: string) {
  const match = value.match(/\/game\/([^/?#\s]+)/);
  return match ? match[1] : value;
}

export function LobbyPanel({
  isIdentityReady,
  joinGameId,
  waitingGames,
  isLoadingGames,
  isCreatingGame,
  isJoiningGame,
  isRealtimeConnected,
  error,
  onCreateGame,
  onJoinGame,
  onJoinGameIdChange,
  onJoinExistingGame,
  onOpenRoom,
  onRefreshGames,
}: LobbyPanelProps) {
  const { user } = useAuth();
  const summary = formatGameSetupSummary(user?.lastGameSettings);

  return (
    <SetupPanelBody
      tab="/play"
      title="Open games"
      intro={
        isRealtimeConnected
          ? "Rooms waiting for a second player. This list updates by itself."
          : "Reconnecting. The list may be out of date until then."
      }
      error={error ? friendlyError(error, "Something went wrong. Try again in a moment.") : null}
      footer={
        <Button variant="secondary" onClick={() => void onCreateGame()} disabled={!isIdentityReady || isCreatingGame}>
          {isCreatingGame ? "Opening a room" : `Open a room: ${summary}`}
        </Button>
      }
    >
      <section aria-labelledby="rooms-title">
        <div className="flex items-center justify-between gap-3">
          <h2 id="rooms-title" className="text-small font-semibold">
            {isLoadingGames ? "Waiting rooms" : `${waitingGames.length} waiting`}
          </h2>
          <Button variant="quiet" className="min-h-10 px-3" onClick={() => void onRefreshGames()}>
            Refresh
          </Button>
        </div>

        {isLoadingGames ? (
          <div className="grid gap-4 py-4" aria-label="Loading rooms">
            {[0, 1, 2].map((row) => (
              <div key={row} className="flex items-center gap-3">
                <div className="grid flex-1 gap-2">
                  <div className="skeleton h-4 w-32" />
                  <div className="skeleton h-3 w-24" />
                </div>
                <div className="skeleton h-11 w-16" />
              </div>
            ))}
          </div>
        ) : waitingGames.length === 0 ? (
          <EmptyState art="no-rooms" title="No one is waiting" compact>
            Open a room below and it shows up here for others.
          </EmptyState>
        ) : (
          <ul className="divide-y divide-line">
            {waitingGames.map((game) => (
              <OpenRoomRow
                key={game.id}
                game={game}
                isJoining={isJoiningGame}
                onJoin={onJoinExistingGame}
                onOpen={onOpenRoom}
              />
            ))}
          </ul>
        )}
      </section>

      <form onSubmit={onJoinGame} className="grid gap-2">
        <TextField
          label="Join with a link or code"
          value={joinGameId}
          onChange={(event) => onJoinGameIdChange(codeFrom(event.target.value.trim()))}
          placeholder="Paste the invite link"
          autoComplete="off"
          spellCheck={false}
        />
        <Button type="submit" variant="secondary" disabled={isJoiningGame || !joinGameId}>
          {isJoiningGame ? "Joining" : "Join game"}
        </Button>
      </form>
    </SetupPanelBody>
  );
}
