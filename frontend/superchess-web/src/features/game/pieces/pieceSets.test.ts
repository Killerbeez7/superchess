import { existsSync } from "node:fs";
import { join } from "node:path";

import { beforeEach, describe, expect, it, vi } from "vitest";

import type { PieceType } from "@/types/game";

import {
  DEFAULT_PIECE_SET,
  getPieceSet,
  getPieceSrc,
  PIECE_SETS,
  setPieceSet,
  subscribeToPieceSet,
} from "./pieceSets";

const TYPES: PieceType[] = ["king", "queen", "rook", "bishop", "knight", "pawn"];

describe("piece sets", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("starts with the default set", () => {
    expect(getPieceSet()).toBe(DEFAULT_PIECE_SET);
  });

  it("remembers the chosen set", () => {
    setPieceSet("classic");
    expect(getPieceSet()).toBe("classic");
  });

  it("falls back to the default when the stored value is unknown", () => {
    window.localStorage.setItem("superchess.piece-set", "glass");
    expect(getPieceSet()).toBe(DEFAULT_PIECE_SET);
  });

  it("tells subscribers about a change until they leave", () => {
    const listener = vi.fn();
    const unsubscribe = subscribeToPieceSet(listener);

    setPieceSet("classic");
    unsubscribe();
    setPieceSet("club");

    expect(listener).toHaveBeenCalledTimes(1);
  });

  it("has an image for every piece in every set", () => {
    for (const set of PIECE_SETS) {
      for (const type of TYPES) {
        for (const color of ["white", "black"] as const) {
          const src = getPieceSrc(set.id, { type, color });
          expect(existsSync(join(process.cwd(), "public", src)), src).toBe(true);
        }
      }
    }
  });
});
