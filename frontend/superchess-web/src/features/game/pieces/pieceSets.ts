import type { PieceColor, PieceType } from "@/types/game";

export type PieceSetId = "club" | "classic";

export type PieceSet = {
  id: PieceSetId;
  label: string;
  /** Shown next to the option. The classic set's licence requires it. */
  credit?: string;
};

export const PIECE_SETS: PieceSet[] = [
  { id: "club", label: "Club" },
  { id: "classic", label: "Classic", credit: "Uray M. János, CC BY-SA" },
];

export const DEFAULT_PIECE_SET: PieceSetId = "club";

const STORAGE_KEY = "superchess.piece-set";

const listeners = new Set<() => void>();
// Keeps the choice for this visit when storage is blocked.
let unsavedChoice: PieceSetId | null = null;

function isPieceSetId(value: string | null): value is PieceSetId {
  return PIECE_SETS.some((set) => set.id === value);
}

export function getPieceSet(): PieceSetId {
  if (unsavedChoice) return unsavedChoice;

  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    return isPieceSetId(stored) ? stored : DEFAULT_PIECE_SET;
  } catch {
    return DEFAULT_PIECE_SET;
  }
}

export function setPieceSet(id: PieceSetId) {
  try {
    window.localStorage.setItem(STORAGE_KEY, id);
    unsavedChoice = null;
  } catch {
    unsavedChoice = id;
  }

  listeners.forEach((listener) => listener());
}

export function subscribeToPieceSet(listener: () => void) {
  listeners.add(listener);
  // Keeps other open tabs in step.
  window.addEventListener("storage", listener);

  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

export function getPieceSrc(
  set: PieceSetId,
  piece: { type: PieceType; color: PieceColor }
) {
  return `/pieces/${set}/${piece.type}-${piece.color === "white" ? "w" : "b"}.svg`;
}
