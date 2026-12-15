"use client";

import { useEffect, useRef, type KeyboardEvent } from "react";

import { getPieceSrc } from "@/features/game/pieces/pieceSets";
import { usePreferences } from "@/features/preferences/usePreferences";
import type { PieceColor, PieceType, PromotionPiece } from "@/types/game";

import type { BoardPerspective } from "./board/ChessBoard";

type PromotionPickerProps = {
  color: PieceColor;
  square: string;
  perspective: BoardPerspective;
  onSelect: (piece: PromotionPiece) => void;
  onCancel: () => void;
};

const choices: Array<{ value: PromotionPiece; label: string; type: PieceType }> = [
  { value: "q", label: "Queen", type: "queen" },
  { value: "n", label: "Knight", type: "knight" },
  { value: "r", label: "Rook", type: "rook" },
  { value: "b", label: "Bishop", type: "bishop" },
];

/**
 * Sits on the promotion square inside the board and grows toward the centre.
 * Q, N, R and B pick directly. Arrows move. Escape cancels.
 */
export function PromotionPicker({ color, square, perspective, onSelect, onCancel }: PromotionPickerProps) {
  const { pieces } = usePreferences();
  const listRef = useRef<HTMLDivElement>(null);

  const file = "abcdefgh".indexOf(square[0]);
  const x = perspective === "white" ? file : 7 - file;
  const fromTop = (square[1] === "8") === (perspective === "white");

  useEffect(() => {
    listRef.current?.querySelector("button")?.focus();
  }, []);

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    event.stopPropagation();
    const buttons = [...(listRef.current?.querySelectorAll("button") ?? [])];
    const index = buttons.indexOf(document.activeElement as HTMLButtonElement);
    const key = event.key.toLowerCase();

    if (event.key === "Escape") {
      event.preventDefault();
      onCancel();
    } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const step = (event.key === "ArrowDown") === fromTop ? 1 : -1;
      buttons[(index + step + buttons.length) % buttons.length]?.focus();
    } else if (choices.some((choice) => choice.value === key)) {
      event.preventDefault();
      onSelect(key as PromotionPiece);
    }
  };

  const shown = fromTop ? choices : [...choices].reverse();

  return (
    <>
      <div className="sc-promo-scrim" onPointerDown={(event) => { event.stopPropagation(); onCancel(); }} />
      <div
        ref={listRef}
        role="group"
        aria-label="Promote pawn to"
        className="sc-promo"
        onKeyDown={handleKeyDown}
        onPointerDown={(event) => event.stopPropagation()}
        style={{
          left: `${x * 12.5}%`,
          ...(fromTop ? { top: 0, transformOrigin: "top" } : { bottom: 0, transformOrigin: "bottom" }),
        }}
      >
        {shown.map((choice) => (
          <button
            key={choice.value}
            type="button"
            aria-label={`${choice.label} (${choice.value.toUpperCase()})`}
            onClick={() => onSelect(choice.value)}
          >
            {/* eslint-disable-next-line @next/next/no-img-element -- small local SVGs */}
            <img src={getPieceSrc(pieces, { type: choice.type, color })} alt="" draggable={false} />
          </button>
        ))}
      </div>
    </>
  );
}
