import { describe, expect, it } from "vitest";

import { applyOptimisticMoveToFen } from "@/utils/board/interactions";
import { getBoardPositionFromGameState } from "@/utils/board/position";

import { initialPieces, reconcilePieces } from "./reconcilePieces";

const START = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";

function play(fen: string, from: string, to: string, promotion?: "q") {
  const before = initialPieces(getBoardPositionFromGameState(fen));
  const nextFen = applyOptimisticMoveToFen(fen, from, to, promotion);
  return { before, after: reconcilePieces(before, getBoardPositionFromGameState(nextFen), null) };
}

const idAt = (state: ReturnType<typeof initialPieces>, square: string) =>
  state.pieces.find((piece) => piece.square === square)?.id;

describe("reconcilePieces", () => {
  it("keeps a moving piece's identity and marks it as moved", () => {
    const { before, after } = play(START, "g1", "f3");
    const knight = after.pieces.find((p) => p.id === idAt(before, "g1"));

    expect(knight).toMatchObject({ square: "f3", moved: true, instant: false });
    expect(after.pieces.filter((p) => p.moved)).toHaveLength(1);
    expect(after.captured).toEqual([]);
  });

  it("slides both king and rook when castling", () => {
    const fen = "r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1";
    const { before, after } = play(fen, "e1", "g1");

    expect(after.pieces.find((p) => p.id === idAt(before, "e1"))?.square).toBe("g1");
    expect(after.pieces.find((p) => p.id === idAt(before, "h1"))?.square).toBe("f1");
  });

  it("hands back a captured piece so it can fade", () => {
    const fen = "4k3/8/8/3p4/4P3/8/8/4K3 w - - 0 1";
    const { before, after } = play(fen, "e4", "d5");

    expect(after.captured).toEqual([expect.objectContaining({ id: idAt(before, "d5"), square: "d5" })]);
    expect(after.pieces.find((p) => p.id === idAt(before, "e4"))?.square).toBe("d5");
  });

  it("removes the pawn taken en passant", () => {
    const fen = "4k3/8/8/3pP3/8/8/8/4K3 w - d6 0 1";
    const { before, after } = play(fen, "e5", "d6");

    expect(after.captured.map((p) => p.square)).toEqual(["d5"]);
    expect(after.pieces.find((p) => p.id === idAt(before, "e5"))?.square).toBe("d6");
  });

  it("turns a promoting pawn into the new piece", () => {
    const fen = "4k3/P7/8/8/8/8/8/4K3 w - - 0 1";
    const { before, after } = play(fen, "a7", "a8", "q");

    expect(after.pieces.find((p) => p.id === idAt(before, "a7"))).toMatchObject({
      square: "a8",
      type: "queen",
      moved: true,
    });
  });

  it("does not slide the piece the player dropped", () => {
    const before = initialPieces(getBoardPositionFromGameState(START));
    const next = applyOptimisticMoveToFen(START, "e2", "e4");
    const after = reconcilePieces(before, getBoardPositionFromGameState(next), "e4");

    expect(after.pieces.find((p) => p.square === "e4")?.instant).toBe(true);
  });

  it("jumps without sliding when many pieces change at once", () => {
    const before = initialPieces(getBoardPositionFromGameState(START));
    const after = reconcilePieces(before, getBoardPositionFromGameState("4k3/8/8/8/8/8/8/4K3 w - - 0 1"), null);

    expect(after.pieces.every((p) => p.instant)).toBe(true);
    expect(after.captured).toEqual([]);
  });
});
