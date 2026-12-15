import type { PieceColor, PieceType } from "@/types/game";
import type { BoardPosition } from "@/utils/board/position";

export type ShownPiece = {
  id: string;
  type: PieceType;
  color: PieceColor;
  square: string;
  /** Moved in the latest change: drawn above the others while it slides. */
  moved: boolean;
  /** Jump without sliding: the player dropped it there, or moved by keyboard. */
  instant: boolean;
};

export type CapturedPiece = Omit<ShownPiece, "moved" | "instant">;

export type BoardPieces = {
  pieces: ShownPiece[];
  captured: CapturedPiece[];
  nextId: number;
};

const FILES = "abcdefgh";
const distance = (a: string, b: string) =>
  Math.hypot(FILES.indexOf(a[0]) - FILES.indexOf(b[0]), Number(a[1]) - Number(b[1]));

export function initialPieces(position: BoardPosition): BoardPieces {
  const pieces = Object.entries(position).map(([square, piece], index) => ({
    id: `p${index}`,
    ...piece,
    square,
    moved: false,
    instant: true,
  }));

  return { pieces, captured: [], nextId: pieces.length };
}

/**
 * Works out which piece went where, so each one keeps its identity and can
 * slide instead of blinking. Captured pieces come back separately so they can
 * fade out. A pawn that reaches the last rank becomes the new piece there.
 */
export function reconcilePieces(
  previous: BoardPieces,
  position: BoardPosition,
  instantSquare: string | null
): BoardPieces {
  const waiting = new Map(Object.entries(position));
  const placed = new Map<string, ShownPiece>();
  const unplaced: ShownPiece[] = [];

  for (const piece of previous.pieces) {
    const there = waiting.get(piece.square);
    if (there && there.type === piece.type && there.color === piece.color) {
      placed.set(piece.id, { ...piece, moved: false, instant: true });
      waiting.delete(piece.square);
    } else {
      unplaced.push(piece);
    }
  }

  const changed = unplaced.length;
  // A jump through several moves at once (reviewing, reconnecting) should not
  // send pieces flying across the board.
  const jump = changed > 4;
  const take = (piece: ShownPiece, square: string, type: PieceType) => {
    placed.set(piece.id, {
      ...piece,
      type,
      square,
      moved: true,
      instant: jump || square === instantSquare,
    });
    waiting.delete(square);
  };

  const leftover: ShownPiece[] = [];
  for (const piece of unplaced) {
    const target = [...waiting.entries()]
      .filter(([, p]) => p.type === piece.type && p.color === piece.color)
      .sort(([a], [b]) => distance(a, piece.square) - distance(b, piece.square))[0];

    if (target) take(piece, target[0], piece.type);
    else leftover.push(piece);
  }

  const captured: CapturedPiece[] = [];
  for (const piece of leftover) {
    const promotion =
      piece.type === "pawn"
        ? [...waiting.entries()].find(
            ([square, p]) =>
              p.color === piece.color &&
              p.type !== "pawn" &&
              square[1] === (piece.color === "white" ? "8" : "1")
          )
        : undefined;

    if (promotion) {
      take(piece, promotion[0], promotion[1].type);
    } else {
      captured.push({ id: piece.id, type: piece.type, color: piece.color, square: piece.square });
    }
  }

  let nextId = previous.nextId;
  const pieces = previous.pieces
    .filter((piece) => placed.has(piece.id))
    .map((piece) => placed.get(piece.id)!);

  for (const [square, piece] of waiting) {
    pieces.push({ id: `p${nextId++}`, ...piece, square, moved: false, instant: true });
  }

  return {
    pieces,
    captured: jump ? [] : [...previous.captured.slice(-2), ...captured],
    nextId,
  };
}

export function positionKey(position: BoardPosition) {
  return Object.keys(position)
    .sort()
    .map((square) => `${square}${position[square].color[0]}${position[square].type}`)
    .join(",");
}
