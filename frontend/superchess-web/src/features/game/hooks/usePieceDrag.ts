"use client";

import { useCallback, useRef, useState } from "react";
import type { PointerEvent as ReactPointerEvent } from "react";
import type { BoardPiece, BoardPosition } from "@/utils/board/position";
import type { BoardPerspective } from "../components/board/ChessBoard";

type Press = {
  from: string;
  piece: BoardPiece | null;
  draggable: boolean;
  suppressTap: boolean;
  startX: number;
  startY: number;
  pointerId: number;
  touch: boolean;
  dragging: boolean;
  hovered: string | null;
};

type UsePieceDragArgs = {
  enabled?: boolean;
  perspective?: BoardPerspective;
  position: BoardPosition | undefined;
  canDrag?: (square: string, piece: BoardPiece) => boolean;
  isLegalDrop?: (from: string, to: string) => boolean;
  onPiecePress?: (square: string, piece: BoardPiece) => boolean | void;
  onTap: (square: string) => void;
  onDragEnd?: (from: string, releasedOn: string | null) => void;
  /** Called just before onDragEnd for a legal drop, so the piece does not slide again. */
  onDrop?: (square: string) => void;
};

const DRAG_THRESHOLD_PX = 8;
const FILES = ["a", "b", "c", "d", "e", "f", "g", "h"] as const;

function squareFromCoords(
  rect: DOMRect,
  clientX: number,
  clientY: number,
  perspective: BoardPerspective
) {
  const x = clientX - rect.left;
  const y = clientY - rect.top;

  if (x < 0 || y < 0 || x > rect.width || y > rect.height) return null;

  const visualCol = Math.min(7, Math.max(0, Math.floor((x / rect.width) * 8)));
  const visualRow = Math.min(7, Math.max(0, Math.floor((y / rect.height) * 8)));

  const boardCol = perspective === "white" ? visualCol : 7 - visualCol;
  const boardRow = perspective === "white" ? visualRow : 7 - visualRow;

  return `${FILES[boardCol]}${8 - boardRow}`;
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

function readVar(element: Element, name: string, fallback: string) {
  return getComputedStyle(element).getPropertyValue(name).trim() || fallback;
}

/**
 * Pointer handling for the board: tap to select and move, or drag. While a
 * piece is dragged its picture is moved directly on the page, so pointer
 * movement never re-renders the board. React state changes only when the
 * drag starts, ends, or crosses into another square.
 */
export function usePieceDrag({
  enabled = true,
  perspective = "white",
  position,
  canDrag,
  isLegalDrop,
  onPiecePress,
  onTap,
  onDragEnd,
  onDrop,
}: UsePieceDragArgs) {
  const boardRef = useRef<HTMLDivElement | null>(null);
  const pressRef = useRef<Press | null>(null);
  const [draggingFrom, setDraggingFrom] = useState<string | null>(null);
  const [hoveredSquare, setHoveredSquare] = useState<string | null>(null);

  const artFor = (square: string) =>
    boardRef.current?.querySelector<HTMLElement>(
      `.sc-piece[data-square="${square}"]:not([data-captured]) .sc-art`
    ) ?? null;

  const placeArt = useCallback((press: Press, clientX: number, clientY: number) => {
    const board = boardRef.current;
    const art = board?.querySelector<HTMLElement>(
      `.sc-piece[data-square="${press.from}"]:not([data-captured]) .sc-art`
    );
    if (!board || !art) return;

    const rect = board.getBoundingClientRect();
    const square = rect.width / 8;
    const x = clamp(clientX, rect.left, rect.right);
    const y = clamp(clientY, rect.top, rect.bottom);
    const fromCol = FILES.indexOf(press.from[0] as (typeof FILES)[number]);
    const fromRow = 8 - Number(press.from[1]);
    const homeCol = perspective === "white" ? fromCol : 7 - fromCol;
    const homeRow = perspective === "white" ? fromRow : 7 - fromRow;

    const dx = x - (rect.left + (homeCol + 0.5) * square);
    // A finger covers the piece, so lift it a little above the touch point.
    const dy = y - (rect.top + (homeRow + 0.5) * square) - (press.touch ? square * 0.35 : 0);
    art.style.transform = `translate3d(${dx}px, ${dy}px, 0)${press.touch ? " scale(1.12)" : ""}`;
  }, [perspective]);

  const handlePointerDown = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => {
      if (!enabled || !boardRef.current) return;
      if (event.pointerType === "mouse" && event.button !== 0) return;
      if (pressRef.current) return;

      event.preventDefault();

      const rect = boardRef.current.getBoundingClientRect();
      const square = squareFromCoords(rect, event.clientX, event.clientY, perspective);
      if (!square) return;

      const piece = position?.[square] ?? null;
      const suppressTap = piece ? onPiecePress?.(square, piece) === true : false;

      pressRef.current = {
        from: square,
        piece,
        draggable: !!piece && (canDrag?.(square, piece) ?? true),
        suppressTap,
        startX: event.clientX,
        startY: event.clientY,
        pointerId: event.pointerId,
        touch: event.pointerType !== "mouse",
        dragging: false,
        hovered: null,
      };

      try {
        event.currentTarget.setPointerCapture(event.pointerId);
      } catch {
        // The pointer can already be gone (a very quick tap). Moves still work without capture.
      }
    },
    [enabled, perspective, position, onPiecePress, canDrag]
  );

  const handlePointerMove = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => {
      const press = pressRef.current;
      if (!press || event.pointerId !== press.pointerId) return;
      event.preventDefault();

      if (!press.dragging) {
        const distance = Math.hypot(event.clientX - press.startX, event.clientY - press.startY);
        if (distance < DRAG_THRESHOLD_PX || !press.draggable) return;

        press.dragging = true;
        setDraggingFrom(press.from);
        const art = artFor(press.from);
        if (art) art.getAnimations().forEach((animation) => animation.cancel());
      }

      placeArt(press, event.clientX, event.clientY);

      const rect = boardRef.current?.getBoundingClientRect();
      const hovered = rect ? squareFromCoords(rect, event.clientX, event.clientY, perspective) : null;
      if (hovered !== press.hovered) {
        press.hovered = hovered;
        setHoveredSquare(hovered && hovered !== press.from ? hovered : null);
      }
    },
    [perspective, placeArt]
  );

  const finish = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>, cancelled: boolean) => {
      const press = pressRef.current;
      if (!press || event.pointerId !== press.pointerId) return;
      event.preventDefault();
      pressRef.current = null;

      if (event.currentTarget.hasPointerCapture(event.pointerId)) {
        event.currentTarget.releasePointerCapture(event.pointerId);
      }

      const rect = boardRef.current?.getBoundingClientRect();
      const releasedOn =
        !cancelled && rect ? squareFromCoords(rect, event.clientX, event.clientY, perspective) : null;
      const art = press.dragging ? artFor(press.from) : null;

      if (press.dragging) {
        setDraggingFrom(null);
        setHoveredSquare(null);
      }

      if (art) {
        const legal = !!releasedOn && releasedOn !== press.from && (isLegalDrop?.(press.from, releasedOn) ?? false);
        const offset = art.style.transform;
        art.style.transform = "";

        if (legal && releasedOn) {
          onDrop?.(releasedOn);
        } else if (offset) {
          // Back to its square with a little weight.
          const board = boardRef.current!;
          const duration = Number.parseFloat(readVar(board, "--sc-spring-return-time", "340"));
          try {
            art.animate([{ transform: offset }, { transform: "none" }], {
              duration,
              easing: readVar(board, "--sc-spring-return", "cubic-bezier(0.23, 1, 0.32, 1)"),
            });
          } catch {
            art.animate([{ transform: offset }, { transform: "none" }], { duration, easing: "ease-out" });
          }
        }
      }

      if (cancelled) {
        if (press.dragging || press.piece) onDragEnd?.(press.from, null);
        return;
      }

      if (!press.dragging) {
        if (releasedOn === press.from && !press.suppressTap) {
          onTap(press.from);
        } else if (press.piece) {
          onDragEnd?.(press.from, releasedOn);
        }
        return;
      }

      onDragEnd?.(press.from, releasedOn);
    },
    [perspective, isLegalDrop, onDrop, onDragEnd, onTap]
  );

  const handlePointerUp = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => finish(event, false),
    [finish]
  );
  const handlePointerCancel = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => finish(event, true),
    [finish]
  );

  return {
    boardRef,
    pointerHandlers: {
      onPointerDown: handlePointerDown,
      onPointerMove: handlePointerMove,
      onPointerUp: handlePointerUp,
      onPointerCancel: handlePointerCancel,
    },
    draggingFrom,
    hoveredSquare,
  };
}
