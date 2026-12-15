import { describe, expect, it } from "vitest";

import type { MoveSummary, PieceColor } from "@/types/game";

import { notateMoves } from "./notation";

function game(...pairs: string[]): MoveSummary[] {
  return pairs.map((pair, index) => {
    const [from, to] = pair.split("-");
    const playerColor: PieceColor = index % 2 ? "black" : "white";
    return { moveNumber: index + 1, from, to, playerColor, createdAtUtc: "" };
  });
}

const sans = (moves: MoveSummary[], fen?: string) => notateMoves(moves, fen).map((m) => m.san);

describe("notateMoves", () => {
  it("writes Légal's Mate in standard notation", () => {
    const moves = game("e2-e4", "e7-e5", "g1-f3", "d7-d6", "f1-c4", "c8-g4", "b1-c3", "g7-g6", "f3-e5", "g4-d1", "c4-f7", "e8-e7", "c3-d5");
    expect(sans(moves)).toEqual(["e4", "e5", "Nf3", "d6", "Bc4", "Bg4", "Nc3", "g6", "Nxe5", "Bxd1", "Bxf7+", "Ke7", "Nd5#"]);
  });

  it("writes castling and says it aloud", () => {
    const moves = game("e2-e4", "e7-e5", "g1-f3", "b8-c6", "f1-c4", "f8-c5", "e1-g1");
    const last = notateMoves(moves).at(-1)!;
    expect(last.san).toBe("O-O");
    expect(last.spoken).toBe("Castles short");
  });

  it("names the file when two knights can reach the same square", () => {
    const moves = game("g1-f3", "g8-f6", "b1-c3", "b8-c6", "c3-e4", "a7-a6", "f3-d4", "a6-a5", "e4-g5", "a5-a4", "d4-e6");
    expect(sans(moves)).toEqual(["Nf3", "Nf6", "Nc3", "Nc6", "Ne4", "a6", "Nd4", "a5", "Ng5", "a4", "Nde6"]);
  });

  it("reads a promotion piece from its next move", () => {
    const moves = game("a2-a4", "h7-h5", "a4-a5", "h5-h4", "a5-a6", "h4-h3", "a6-b7", "h3-g2", "b7-a8", "g2-h1", "a8-c7");
    const promotion = notateMoves(moves)[8];
    expect(promotion.san).toBe("bxa8=N");
  });

  it("falls back to plain squares when the replay can't follow", () => {
    const moves = game("e2-e4", "e2-e4");
    expect(sans(moves)).toEqual(["e4", "e2–e4"]);
  });
});
