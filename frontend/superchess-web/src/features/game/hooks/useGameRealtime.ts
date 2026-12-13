"use client";

import { useEffect, useEffectEvent, useState } from "react";
import { createGameHubConnection } from "@/lib/realtime/gameHub";
import { normalizeGameResponse, normalizeGameResponses } from "@/lib/api/games";
import type { GameResponse } from "@/types/game";

type Handler = (game: GameResponse) => void;
type OpenGamesHandler = (games: GameResponse[]) => void;

type UseGameRealtimeOptions = {
  gameId?: string;
  onPlayerJoined?: Handler;
  onMovePlayed?: Handler;
  onOpenGamesChanged?: OpenGamesHandler;
  /**
   * Called once the room or lobby has been rejoined after a dropped connection.
   * Events sent during the gap are lost, so refetch the current state here.
   */
  onReconnected?: () => void;
};

export function useGameRealtime({
  gameId,
  onPlayerJoined,
  onMovePlayed,
  onOpenGamesChanged,
  onReconnected,
}: UseGameRealtimeOptions) {
  const [isConnected, setIsConnected] = useState(false);
  const shouldJoinLobby = !!onOpenGamesChanged;

  // Effect events always see the latest handlers, so a handler that changes after
  // every move does not tear down and rebuild the connection.
  const handlePlayerJoined = useEffectEvent((game: GameResponse) => {
    onPlayerJoined?.(normalizeGameResponse(game));
  });

  const handleMovePlayed = useEffectEvent((game: GameResponse) => {
    onMovePlayed?.(normalizeGameResponse(game));
  });

  const handleOpenGamesChanged = useEffectEvent((games: GameResponse[]) => {
    onOpenGamesChanged?.(normalizeGameResponses(games));
  });

  const handleReconnected = useEffectEvent(() => {
    onReconnected?.();
  });

  useEffect(() => {
    if (!gameId && !shouldJoinLobby) return;

    const connection = createGameHubConnection();
    let isAlive = true;
    let didJoinRoom = false;
    let didJoinLobby = false;

    connection.on("PlayerJoined", (game: GameResponse) => handlePlayerJoined(game));
    connection.on("MovePlayed", (game: GameResponse) => handleMovePlayed(game));
    connection.on("OpenGamesChanged", (games: GameResponse[]) =>
      handleOpenGamesChanged(games)
    );

    // Group membership belongs to a connection id, so this must run again after
    // every reconnect.
    async function joinGroups() {
      if (shouldJoinLobby) {
        await connection.invoke("JoinLobby");
        didJoinLobby = true;
      }

      if (gameId) {
        await connection.invoke("JoinGameRoom", gameId);
        didJoinRoom = true;
      }
    }

    connection.onreconnecting(() => {
      if (isAlive) setIsConnected(false);
    });

    connection.onreconnected(async () => {
      if (!isAlive) return;

      try {
        await joinGroups();
        if (!isAlive) return;

        setIsConnected(true);
        // Refetch only after rejoining, so no move can fall between the two.
        handleReconnected();
      } catch (err) {
        // If the connection dropped again, the next reconnect retries the join.
        if (isAlive) console.error("SignalR rejoin failed:", err);
      }
    });

    connection.onclose(() => {
      if (isAlive) setIsConnected(false);
    });

    (async () => {
      try {
        await connection.start();

        if (!isAlive) {
          await connection.stop();
          return;
        }

        await joinGroups();

        if (!isAlive) {
          await connection.stop();
          return;
        }

        setIsConnected(true);
      } catch (err) {
        if (isAlive) {
          console.error("SignalR connection failed:", err);
          setIsConnected(false);
        }
      }
    })();

    return () => {
      isAlive = false;
      setIsConnected(false);

      connection.off("PlayerJoined");
      connection.off("MovePlayed");
      connection.off("OpenGamesChanged");

      void (async () => {
        try {
          if (didJoinLobby && connection.state === "Connected") {
            await connection.invoke("LeaveLobby").catch(() => {});
          }

          if (gameId && didJoinRoom && connection.state === "Connected") {
            await connection.invoke("LeaveGameRoom", gameId).catch(() => {});
          }

          // A reconnecting connection keeps retrying until it is stopped.
          if (connection.state === "Connected" || connection.state === "Reconnecting") {
            await connection.stop();
          }
        } catch (err) {
          console.error("SignalR cleanup failed:", err);
        }
      })();
    };
  }, [gameId, shouldJoinLobby]);

  return { isConnected };
}
