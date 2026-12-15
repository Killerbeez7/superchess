"use client";

import { useEffect, useMemo, useRef, useState } from "react";

import { ChessBoard } from "@/features/game/components/board/ChessBoard";
import type { MoveSummary, PieceColor } from "@/types/game";
import { notateMoves } from "@/utils/board/notation";
import { createStartPosition, getBoardPositionFromGameState } from "@/utils/board/position";

// Légal's Mate: a famous trap from the 18th century, seven moves long.
const LINE = ["e2-e4", "e7-e5", "g1-f3", "d7-d6", "f1-c4", "c8-g4", "b1-c3", "g7-g6", "f3-e5", "g4-d1", "c4-f7", "e8-e7", "c3-d5"];
const MOVES: MoveSummary[] = LINE.map((pair, index) => {
  const [from, to] = pair.split("-");
  const playerColor: PieceColor = index % 2 ? "black" : "white";
  return { moveNumber: index + 1, from, to, playerColor, createdAtUtc: "" };
});
const STEP_MS = 2400;
const START = createStartPosition();

/**
 * A board that slowly replays a short game. It pauses when off screen or in a
 * background tab, and holds still for anyone who prefers reduced motion.
 */
export function AmbientBoard({ caption = true }: { caption?: boolean }) {
  const notated = useMemo(() => notateMoves(MOVES), []);
  const [step, setStep] = useState(0);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let visible = true;
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
    });
    if (ref.current) observer.observe(ref.current);

    const id = window.setInterval(() => {
      if (!visible || document.hidden) return;
      // Hold the final position a little longer before starting again.
      setStep((current) => (current >= notated.length + 1 ? 0 : current + 1));
    }, STEP_MS);

    return () => {
      observer.disconnect();
      window.clearInterval(id);
    };
  }, [notated.length]);

  const shown = Math.min(step, notated.length);
  const move = shown > 0 ? notated[shown - 1] : null;
  const position = useMemo(() => (move?.fen ? getBoardPositionFromGameState(move.fen) : START), [move]);
  const isMate = shown === notated.length;

  return (
    <figure ref={ref} className="grid gap-3">
      <ChessBoard
        ambient
        position={position}
        lastMoveFrom={move?.from}
        lastMoveTo={move?.to}
        checkedSquare={move?.san.includes("+") ? "e8" : null}
        matedSquare={isMate ? "e7" : null}
        label="A board replaying Légal’s Mate"
      />
      {caption ? (
        <figcaption className="flex items-baseline justify-between gap-3 text-small text-ink-muted">
          <span>Légal’s Mate, an 18th-century trap</span>
          <span className="tabular-nums" aria-hidden>
            {move ? `${Math.ceil(shown / 2)}. ${move.color === "black" ? "… " : ""}${move.san}` : "Start"}
          </span>
        </figcaption>
      ) : null}
    </figure>
  );
}
