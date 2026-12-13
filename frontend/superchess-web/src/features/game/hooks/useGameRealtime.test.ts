import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createGameHubConnection } from "@/lib/realtime/gameHub";
import type { GameResponse } from "@/types/game";
import { useGameRealtime } from "./useGameRealtime";

vi.mock("@/lib/realtime/gameHub", () => ({ createGameHubConnection: vi.fn() }));

type Listener = (...args: unknown[]) => unknown;

// Mimics the hub: group membership is lost whenever the connection drops.
class FakeConnection {
  state = "Disconnected";
  groups = new Set<string>();
  handlers = new Map<string, Listener>();
  reconnecting: Listener[] = [];
  reconnected: Listener[] = [];
  closed: Listener[] = [];

  start = vi.fn(async () => {
    this.state = "Connected";
  });
  stop = vi.fn(async () => {
    this.state = "Disconnected";
  });
  invoke = vi.fn(async (method: string, gameId?: string) => {
    if (method === "JoinLobby") this.groups.add("lobby");
    if (method === "JoinGameRoom") this.groups.add(`game:${gameId}`);
  });

  on(event: string, handler: Listener) {
    this.handlers.set(event, handler);
  }
  off(event: string) {
    this.handlers.delete(event);
  }
  onreconnecting(listener: Listener) {
    this.reconnecting.push(listener);
  }
  onreconnected(listener: Listener) {
    this.reconnected.push(listener);
  }
  onclose(listener: Listener) {
    this.closed.push(listener);
  }

  drop() {
    this.state = "Reconnecting";
    this.groups.clear();
    this.reconnecting.forEach((listener) => listener());
  }
  async reconnect() {
    this.state = "Connected";
    await Promise.all(this.reconnected.map((listener) => listener("new-id")));
  }
  close() {
    this.state = "Disconnected";
    this.groups.clear();
    this.closed.forEach((listener) => listener());
  }
  broadcast(group: string, event: string, payload: unknown) {
    if (this.groups.has(group)) this.handlers.get(event)?.(payload);
  }
}

const game = { id: "g1", moves: [] } as unknown as GameResponse;

let connections: FakeConnection[];

beforeEach(() => {
  connections = [];
  vi.mocked(createGameHubConnection).mockImplementation(() => {
    const connection = new FakeConnection();
    connections.push(connection);
    return connection as unknown as ReturnType<typeof createGameHubConnection>;
  });
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

async function renderConnected(options: Parameters<typeof useGameRealtime>[0]) {
  const view = renderHook((props) => useGameRealtime(props), { initialProps: options });
  await act(async () => {});
  return view;
}

describe("useGameRealtime", () => {
  it("reports the connection as down while reconnecting and after it closes", async () => {
    const { result } = await renderConnected({ gameId: "g1" });
    expect(result.current.isConnected).toBe(true);

    act(() => connections[0].drop());
    expect(result.current.isConnected).toBe(false);

    await act(() => connections[0].reconnect());
    expect(result.current.isConnected).toBe(true);

    act(() => connections[0].close());
    expect(result.current.isConnected).toBe(false);
  });

  it("rejoins the game room so moves keep arriving after a reconnect", async () => {
    const onMovePlayed = vi.fn();
    await renderConnected({ gameId: "g1", onMovePlayed });

    act(() => connections[0].drop());
    await act(() => connections[0].reconnect());
    act(() => connections[0].broadcast("game:g1", "MovePlayed", game));

    expect(onMovePlayed).toHaveBeenCalledExactlyOnceWith(game);
  });

  it("rejoins the lobby so open games keep arriving after a reconnect", async () => {
    const onOpenGamesChanged = vi.fn();
    await renderConnected({ onOpenGamesChanged });

    act(() => connections[0].drop());
    await act(() => connections[0].reconnect());
    act(() => connections[0].broadcast("lobby", "OpenGamesChanged", [game]));

    expect(onOpenGamesChanged).toHaveBeenCalledExactlyOnceWith([game]);
  });

  it("asks for a refetch only after the room has been rejoined", async () => {
    const groupsAtRefetch: string[][] = [];
    const onReconnected = vi.fn(() => {
      groupsAtRefetch.push([...connections[0].groups]);
    });
    await renderConnected({ gameId: "g1", onReconnected });
    expect(onReconnected).not.toHaveBeenCalled();

    act(() => connections[0].drop());
    await act(() => connections[0].reconnect());

    expect(groupsAtRefetch).toEqual([["game:g1"]]);
  });

  it("stays disconnected if the rejoin fails, then recovers on the next reconnect", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const onReconnected = vi.fn();
    const { result } = await renderConnected({ gameId: "g1", onReconnected });

    act(() => connections[0].drop());
    connections[0].invoke.mockRejectedValueOnce(new Error("dropped again"));
    await act(() => connections[0].reconnect());
    expect(result.current.isConnected).toBe(false);
    expect(onReconnected).not.toHaveBeenCalled();

    act(() => connections[0].drop());
    await act(() => connections[0].reconnect());
    expect(result.current.isConnected).toBe(true);
    expect(onReconnected).toHaveBeenCalledOnce();
  });

  it("keeps one connection when handlers change and calls the latest handler", async () => {
    const first = vi.fn();
    const latest = vi.fn();
    const { rerender } = await renderConnected({ gameId: "g1", onMovePlayed: first });

    rerender({ gameId: "g1", onMovePlayed: latest });
    await act(async () => {});
    act(() => connections[0].broadcast("game:g1", "MovePlayed", game));

    expect(connections).toHaveLength(1);
    expect(first).not.toHaveBeenCalled();
    expect(latest).toHaveBeenCalledOnce();
  });

  it("stops a connection that is still reconnecting on unmount", async () => {
    const { unmount } = await renderConnected({ gameId: "g1" });

    act(() => connections[0].drop());
    unmount();
    await act(async () => {});

    expect(connections[0].stop).toHaveBeenCalledOnce();
  });
});
