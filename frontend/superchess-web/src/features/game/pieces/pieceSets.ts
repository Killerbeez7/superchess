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

export function getPieceSrc(set: PieceSetId, piece: { type: PieceType; color: PieceColor }) {
  return `/pieces/${set}/${piece.type}-${piece.color === "white" ? "w" : "b"}.svg`;
}
