import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { getGame } from "@/lib/api/games";
import type { GameResponse } from "@/types/game";
import { useGame } from "./useGame";

vi.mock("@/lib/api/games", () => ({ getGame: vi.fn() }));

const gameAt = (id: string, updatedAtUtc: string) =>
  ({ id, updatedAtUtc, moves: [] }) as unknown as GameResponse;

const older = gameAt("g1", "2026-01-01T10:00:00.1234567Z");
const newer = gameAt("g1", "2026-01-01T10:00:05.1234567Z");

afterEach(cleanup);

async function renderWith(initial: GameResponse) {
  vi.mocked(getGame).mockResolvedValue(initial);
  const view = renderHook(() => useGame("g1"));
  await act(async () => {});
  return view;
}

describe("useGame refresh", () => {
  it("applies a newer game", async () => {
    const { result } = await renderWith(older);

    vi.mocked(getGame).mockResolvedValue(newer);
    await act(() => result.current.refresh({ silent: true }));

    expect(result.current.game).toBe(newer);
  });

  it("does not overwrite a realtime update with a slower, older response", async () => {
    const { result } = await renderWith(older);

    let respond!: (game: GameResponse) => void;
    vi.mocked(getGame).mockReturnValue(new Promise((resolve) => (respond = resolve)));

    await act(async () => {
      const refreshing = result.current.refresh({ silent: true });
      result.current.setGame(newer);
      respond(older);
      await refreshing;
    });

    expect(result.current.game).toBe(newer);
  });
});
