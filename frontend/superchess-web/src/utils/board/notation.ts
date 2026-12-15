import type { MoveSummary, PieceColor, PieceType, PromotionPiece } from "@/types/game";

import {
  applyOptimisticMoveToFen,
  getCandidateSquares,
  getCastlingRightsFromFen,
  getEnPassantSquareFromFen,
  isKingInCheck,
} from "./interactions";
import { getBoardPositionFromGameState, type BoardPosition } from "./position";

export const START_FEN = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";

export type NotatedMove = {
  /** Standard notation: Nf3, exd5, O-O, e8=Q#. Plain squares when the replay can't follow. */
  san: string;
  /** For screen readers: "Knight takes e5, check". */
  spoken: string;
  color: PieceColor;
  from: string;
  to: string;
  /** Position after the move, or null when the replay lost track. */
  fen: string | null;
};

const LETTER: Record<PieceType, string> = { king: "K", queen: "Q", rook: "R", bishop: "B", knight: "N", pawn: "" };
const PROMOTION_TYPE: Record<PromotionPiece, PieceType> = { q: "queen", r: "rook", b: "bishop", n: "knight" };
const FILES = "abcdefgh";

const delta = (from: string, to: string) => ({
  dx: Math.abs(FILES.indexOf(to[0]) - FILES.indexOf(from[0])),
  dy: Math.abs(Number(to[1]) - Number(from[1])),
});

/**
 * The API does not say which piece a pawn became. Read it from what that piece
 * does next, or from the current position if it never moved again. Defaults to
 * a queen, by far the most common choice.
 */
function promotionFor(moves: MoveSummary[], index: number, currentPosition: BoardPosition | null) {
  const square = moves[index].to;

  for (const later of moves.slice(index + 1)) {
    if (later.to === square && later.playerColor !== moves[index].playerColor) {
      return { piece: "q" as PromotionPiece, known: false };
    }
    if (later.from === square) {
      const { dx, dy } = delta(later.from, later.to);
      if ((dx === 1 && dy === 2) || (dx === 2 && dy === 1)) return { piece: "n" as PromotionPiece, known: true };
      return { piece: "q" as PromotionPiece, known: false };
    }
  }

  const there = currentPosition?.[square];
  if (there && there.type !== "pawn" && there.color === moves[index].playerColor) {
    const letter = Object.entries(PROMOTION_TYPE).find(([, type]) => type === there.type)?.[0];
    if (letter) return { piece: letter as PromotionPiece, known: true };
  }

  return { piece: "q" as PromotionPiece, known: false };
}

/** Castling rights the quick move helper does not update. */
function updateCastling(fen: string, from: string, to: string) {
  let rights = getCastlingRightsFromFen(fen);
  const lose: Record<string, string> = { e1: "KQ", e8: "kq", h1: "K", a1: "Q", h8: "k", a8: "q" };
  for (const square of [from, to]) {
    for (const right of lose[square] ?? "") rights = rights.replace(right, "");
  }
  const parts = fen.split(" ");
  if (parts.length >= 3) parts[2] = rights || "-";
  return parts.join(" ");
}

function hasAnyMove(position: BoardPosition, color: PieceColor, fen: string) {
  const enPassant = getEnPassantSquareFromFen(fen);
  const rights = getCastlingRightsFromFen(fen);
  return Object.entries(position).some(
    ([square, piece]) =>
      piece.color === color && getCandidateSquares(position, square, piece, enPassant, rights).length > 0
  );
}

export function notateMoves(moves: MoveSummary[], currentFen?: string | null): NotatedMove[] {
  const currentPosition = currentFen ? getBoardPositionFromGameState(currentFen) : null;
  const result: NotatedMove[] = [];
  let fen: string | null = START_FEN;

  moves.forEach((move, index) => {
    const plain = (): NotatedMove => ({
      san: `${move.from}–${move.to}`,
      spoken: `${move.from} to ${move.to}`,
      color: move.playerColor,
      from: move.from,
      to: move.to,
      fen: null,
    });

    if (!fen) {
      result.push(plain());
      return;
    }

    const position = getBoardPositionFromGameState(fen);
    const piece = position[move.from];
    if (!piece || piece.color !== move.playerColor) {
      fen = null;
      result.push(plain());
      return;
    }

    const enPassant = getEnPassantSquareFromFen(fen);
    const rights = getCastlingRightsFromFen(fen);
    const target = position[move.to];
    const { dx } = delta(move.from, move.to);
    const isCastle = piece.type === "king" && dx === 2;
    const isCapture = !!target || (piece.type === "pawn" && dx === 1);
    const promotes = piece.type === "pawn" && (move.to[1] === "8" || move.to[1] === "1");
    const promotion = promotes ? promotionFor(moves, index, currentPosition) : null;

    let san: string;
    let spoken: string;

    if (isCastle) {
      const long = FILES.indexOf(move.to[0]) < FILES.indexOf(move.from[0]);
      san = long ? "O-O-O" : "O-O";
      spoken = long ? "Castles long" : "Castles short";
    } else {
      let prefix = LETTER[piece.type];
      if (piece.type === "pawn" && isCapture) {
        prefix = move.from[0];
      } else if (piece.type !== "pawn") {
        const rivals = Object.entries(position).filter(
          ([square, other]) =>
            square !== move.from &&
            other.type === piece.type &&
            other.color === piece.color &&
            getCandidateSquares(position, square, other, enPassant, rights).includes(move.to)
        );
        if (rivals.length) {
          const sameFile = rivals.some(([square]) => square[0] === move.from[0]);
          const sameRank = rivals.some(([square]) => square[1] === move.from[1]);
          prefix += !sameFile ? move.from[0] : !sameRank ? move.from[1] : move.from;
        }
      }

      const promoted = promotion ? PROMOTION_TYPE[promotion.piece] : null;
      san = `${prefix}${isCapture ? "x" : ""}${move.to}${
        promotion ? `=${promotion.known ? LETTER[promoted!] : "?"}` : ""
      }`;
      spoken = `${piece.type === "pawn" ? "Pawn" : piece.type[0].toUpperCase() + piece.type.slice(1)} ${
        isCapture ? "takes" : "to"
      } ${move.to}${promoted ? `, becomes a ${promotion!.known ? promoted : "new piece"}` : ""}`;
    }

    const next = updateCastling(applyOptimisticMoveToFen(fen, move.from, move.to, promotion?.piece), move.from, move.to);
    const nextPosition = getBoardPositionFromGameState(next);
    const opponent: PieceColor = move.playerColor === "white" ? "black" : "white";

    if (isKingInCheck(nextPosition, opponent)) {
      const mate = !hasAnyMove(nextPosition, opponent, next);
      san += mate ? "#" : "+";
      spoken += mate ? ", checkmate" : ", check";
    }

    fen = next;
    result.push({ san, spoken, color: move.playerColor, from: move.from, to: move.to, fen: next });
  });

  return result;
}
