import { existsSync } from "node:fs";
import { join } from "node:path";

import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  DEFAULT_PREFERENCES,
  getPreferences,
  setPreference,
  STORAGE_KEY,
  subscribeToPreferences,
} from "@/features/preferences/preferences";
import type { PieceType } from "@/types/game";

import { getPieceSrc, PIECE_SETS } from "./pieceSets";

const TYPES: PieceType[] = ["king", "queen", "rook", "bishop", "knight", "pawn"];

describe("preferences", () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.matchMedia ??= () => ({ matches: false }) as MediaQueryList;
  });

  it("starts with the defaults", () => {
    expect(getPreferences()).toEqual(DEFAULT_PREFERENCES);
  });

  it("remembers a change and applies the theme and board", () => {
    setPreference("pieces", "classic");
    setPreference("theme", "light");
    setPreference("board", "moss");

    expect(getPreferences()).toMatchObject({ pieces: "classic", theme: "light", board: "moss" });
    expect(document.documentElement.dataset).toMatchObject({ theme: "light", board: "moss" });
  });

  it("ignores stored values it does not know", () => {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ pieces: "glass", sound: "loud" }));
    expect(getPreferences()).toEqual(DEFAULT_PREFERENCES);
  });

  it("returns the same object until something changes", () => {
    expect(getPreferences()).toBe(getPreferences());
  });

  it("tells subscribers about a change until they leave", () => {
    const listener = vi.fn();
    const unsubscribe = subscribeToPreferences(listener);

    setPreference("sound", false);
    unsubscribe();
    setPreference("sound", true);

    expect(listener).toHaveBeenCalledTimes(1);
  });
});

describe("piece sets", () => {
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
