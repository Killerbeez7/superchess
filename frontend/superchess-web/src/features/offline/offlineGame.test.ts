import { describe, expect, it } from "vitest";

import { offlineReducer, type OfflineSettings } from "./useOfflineGame";

const settings: OfflineSettings = { opponent: "human", level: 3, color: "white", initialMs: 60_000, incrementMs: 2_000 };
const reduce = offlineReducer(settings);
const start = { moves: [] as string[], clocks: { white: 60_000, black: 60_000 }, turnStartedAt: null, result: null };

function play(moves: [string, string][], every = 1_000) {
  let state: ReturnType<typeof reduce> = start;
  let at = 0;
  for (const [from, to] of moves) {
    at += every;
    state = reduce(state, { type: "move", from, to, at });
  }
  return state;
}

describe("offline game rules", () => {
  it("starts the clocks only after White's first move, then adds the increment", () => {
    const afterWhite = play([["e2", "e4"]]);
    expect(afterWhite.clocks.white).toBe(60_000);
    expect(afterWhite.turnStartedAt).toBe(1_000);

    const afterBlack = play([["e2", "e4"], ["e7", "e5"]], 1_000);
    // Black used one second, then gained two.
    expect(afterBlack.clocks.black).toBe(61_000);
  });

  it("ignores illegal moves", () => {
    const state = reduce(start, { type: "move", from: "e2", to: "e5", at: 1 });
    expect(state).toBe(start);
  });

  it("ends on checkmate with the right winner", () => {
    const state = play([["f2", "f3"], ["e7", "e5"], ["g2", "g4"], ["d8", "h4"]]);
    expect(state.result).toEqual({ winner: "black", reason: "checkmate" });
    // Nothing moves after the game ends.
    expect(reduce(state, { type: "move", from: "e1", to: "f2", at: 9_999 })).toBe(state);
  });

  it("calls a draw on threefold repetition", () => {
    const shuffle: [string, string][] = [["g1", "f3"], ["g8", "f6"], ["f3", "g1"], ["f6", "g8"]];
    const state = play([...shuffle, ...shuffle]);
    expect(state.result).toEqual({ winner: null, reason: "repetition" });
  });

  it("loses on time, and on resignation", () => {
    const running = play([["e2", "e4"]]);
    expect(reduce(running, { type: "flag", color: "black" }).result).toEqual({ winner: "white", reason: "timeout" });
    expect(reduce(running, { type: "resign", loser: "white" }).result).toEqual({ winner: "black", reason: "resignation" });
  });

  it("restarts to the starting position and full clocks", () => {
    const state = reduce(play([["e2", "e4"], ["e7", "e5"]]), { type: "restart" });
    expect(state).toEqual(start);
  });
});
