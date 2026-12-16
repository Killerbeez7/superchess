import { Chess } from "chess.js";
import { describe, expect, it } from "vitest";

import { chooseBotMove, type BotLevel } from "./bot";

const LEVELS: BotLevel[] = [1, 2, 3];

describe("chooseBotMove", () => {
  // Scholar's mate: Qxf7 is checkmate.
  const MATE_IN_ONE = "r1bqkbnr/pppp1ppp/2n5/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4";

  it.each(LEVELS)("level %i ranks the mate in one first", (level) => {
    // random() = 0 picks the top of the pool.
    expect(chooseBotMove(MATE_IN_ONE, level, () => 0)?.san).toBe("Qxf7#");
  });

  it("level 3 always plays the mate; levels 1 and 2 pick from their top three, as on the server", () => {
    for (let i = 0; i < 5; i++) expect(chooseBotMove(MATE_IN_ONE, 3)?.san).toBe("Qxf7#");
    const picks = new Set([0, 0.4, 0.8].map((r) => chooseBotMove(MATE_IN_ONE, 1, () => r)?.san));
    expect(picks.size).toBe(3);
  });

  it("level 3 takes a free queen", () => {
    const fen = "4k3/8/8/3q4/8/8/8/3RK3 w - - 0 1";
    expect(chooseBotMove(fen, 3)?.san).toBe("Rxd5");
  });

  it("level 3 does not leave its queen where a pawn can take it", () => {
    const fen = "4k3/8/2p5/8/8/8/8/3QK3 w - - 0 1";
    const move = chooseBotMove(fen, 3)!;
    const after = new Chess(fen);
    after.move(move);
    const attacked = after.moves({ verbose: true }).some((reply) => reply.captured === "q");
    expect(attacked).toBe(false);
  });

  it("returns null when there is no legal move", () => {
    expect(chooseBotMove("7k/5Q2/6K1/8/8/8/8/8 b - - 0 1", 3)).toBeNull();
  });

  it("only ever plays legal moves, and quickly", () => {
    const game = new Chess();
    const started = performance.now();
    for (let ply = 0; ply < 40 && !game.isGameOver(); ply++) {
      const move = chooseBotMove(game.fen(), 3);
      expect(move).not.toBeNull();
      expect(() => game.move(move!.san)).not.toThrow();
    }
    // 40 level-3 moves; each must leave the interface responsive.
    expect((performance.now() - started) / 40).toBeLessThan(400);
  });
});
