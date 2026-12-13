"use client";

import { useSyncExternalStore } from "react";

import { DEFAULT_PIECE_SET, getPieceSet, subscribeToPieceSet } from "./pieceSets";

export function usePieceSet() {
  return useSyncExternalStore(subscribeToPieceSet, getPieceSet, () => DEFAULT_PIECE_SET);
}
