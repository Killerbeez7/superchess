"use client";

import { memo, useCallback, useMemo, useState, type KeyboardEvent, type ReactNode } from "react";

import { getPieceSrc } from "@/features/game/pieces/pieceSets";
import { usePieceDrag } from "@/features/game/hooks/usePieceDrag";
import { usePreferences } from "@/features/preferences/usePreferences";
import type { BoardPiece, BoardPosition } from "@/utils/board/position";

import {
  initialPieces,
  positionKey,
  reconcilePieces,
  type BoardPieces,
} from "./reconcilePieces";

export type BoardPerspective = "white" | "black";

type ChessBoardProps = {
  position?: BoardPosition;
  perspective?: BoardPerspective;
  interactive?: boolean;
  selectedSquare?: string | null;
  /** The selected piece can't move right now: mark it quietly, show no hints. */
  selectionMuted?: boolean;
  candidateSquares?: string[];
  lastMoveFrom?: string | null;
  lastMoveTo?: string | null;
  checkedSquare?: string | null;
  matedSquare?: string | null;
  /** A move waiting on the promotion choice: the pawn is shown on its new square. */
  pendingMove?: { from: string; to: string } | null;
  label?: string;
  ambient?: boolean;
  canDrag?: (square: string, piece: BoardPiece) => boolean;
  onSquareTap?: (square: string) => void;
  onPiecePress?: (square: string, piece: BoardPiece) => boolean | void;
  onDragEnd?: (from: string, releasedOn: string | null) => void;
  onFlip?: () => void;
  children?: ReactNode;
};

const FILES = ["a", "b", "c", "d", "e", "f", "g", "h"] as const;
const EMPTY: string[] = [];

function visualCoords(square: string, perspective: BoardPerspective) {
  const col = FILES.indexOf(square[0] as (typeof FILES)[number]);
  const row = 8 - Number(square[1]);
  return perspective === "white" ? { x: col, y: row } : { x: 7 - col, y: 7 - row };
}

function squareAt(x: number, y: number, perspective: BoardPerspective) {
  const col = perspective === "white" ? x : 7 - x;
  const row = perspective === "white" ? y : 7 - y;
  return `${FILES[col]}${8 - row}`;
}

function describe(piece: BoardPiece | undefined) {
  return piece ? `${piece.color} ${piece.type}` : "empty";
}

function ChessBoardImpl({
  position,
  perspective = "white",
  interactive = false,
  selectedSquare = null,
  selectionMuted = false,
  candidateSquares = EMPTY,
  lastMoveFrom = null,
  lastMoveTo = null,
  checkedSquare = null,
  matedSquare = null,
  pendingMove = null,
  label = "Chessboard",
  ambient = false,
  canDrag,
  onSquareTap,
  onPiecePress,
  onDragEnd,
  onFlip,
  children,
}: ChessBoardProps) {
  const preferences = usePreferences();

  const shown = useMemo(() => {
    const base = position ?? {};
    if (!pendingMove || !base[pendingMove.from]) return base;
    const next = { ...base };
    next[pendingMove.to] = next[pendingMove.from];
    delete next[pendingMove.from];
    return next;
  }, [position, pendingMove]);

  // Piece identities survive position changes so moves can slide.
  const key = positionKey(shown);
  const [state, setState] = useState(() => ({ key, board: initialPieces(shown) }));
  const [instantSquare, setInstantSquare] = useState<string | null>(null);
  if (state.key !== key) {
    setState({ key, board: reconcilePieces(state.board, shown, instantSquare) });
    setInstantSquare(null);
  }
  const board: BoardPieces = state.board;

  const removeCaptured = useCallback((id: string) => {
    setState((current) => ({
      ...current,
      board: { ...current.board, captured: current.board.captured.filter((p) => p.id !== id) },
    }));
  }, []);

  const candidates = selectionMuted ? EMPTY : candidateSquares;
  const isLegalDrop = useCallback(
    (from: string, to: string) => from === selectedSquare && candidates.includes(to),
    [candidates, selectedSquare]
  );

  const isInteractive = interactive && (!!onSquareTap || !!onPiecePress || !!onDragEnd);
  const { boardRef, pointerHandlers, draggingFrom, hoveredSquare } = usePieceDrag({
    enabled: isInteractive,
    perspective,
    position: shown,
    canDrag,
    isLegalDrop,
    onPiecePress,
    onTap: (square) => onSquareTap?.(square),
    onDragEnd,
    onDrop: setInstantSquare,
  });

  // Keyboard: arrows move a cursor, Enter or Space acts like a tap.
  const [cursor, setCursor] = useState<string | null>(null);
  const homeSquare = perspective === "white" ? "e2" : "e7";
  const focusSquare = cursor ?? homeSquare;

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const target = (event.target as HTMLElement).closest<HTMLElement>("[data-square]");
    const square = target?.dataset.square;
    if (!square) return;

    const { x, y } = visualCoords(square, perspective);
    const moves: Record<string, [number, number]> = {
      ArrowUp: [0, -1],
      ArrowDown: [0, 1],
      ArrowLeft: [-1, 0],
      ArrowRight: [1, 0],
    };

    if (moves[event.key]) {
      event.preventDefault();
      const [dx, dy] = moves[event.key];
      const next = squareAt(Math.min(7, Math.max(0, x + dx)), Math.min(7, Math.max(0, y + dy)), perspective);
      setCursor(next);
      boardRef.current?.querySelector<HTMLElement>(`[data-square="${next}"][role="gridcell"]`)?.focus();
      return;
    }

    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      // Moves made by keyboard appear at once: no slide to wait for.
      if (selectedSquare && candidates.includes(square)) setInstantSquare(square);
      onSquareTap?.(square);
      return;
    }

    if (event.key === "Escape" && selectedSquare) {
      event.preventDefault();
      onSquareTap?.(selectedSquare);
      return;
    }

    if ((event.key === "f" || event.key === "F") && onFlip) {
      event.preventDefault();
      onFlip();
    }
  };

  const hintOrder = useMemo(() => {
    if (!selectedSquare || !preferences.moveHints) return new Map<string, number>();
    const from = visualCoords(selectedSquare, perspective);
    const sorted = [...candidates].sort((a, b) => {
      const pa = visualCoords(a, perspective);
      const pb = visualCoords(b, perspective);
      return Math.hypot(pa.x - from.x, pa.y - from.y) - Math.hypot(pb.x - from.x, pb.y - from.y);
    });
    return new Map(sorted.map((square, index) => [square, index]));
  }, [candidates, perspective, preferences.moveHints, selectedSquare]);
  const hintStep = Math.min(10, 80 / Math.max(1, hintOrder.size));

  const rows = [];
  for (let y = 0; y < 8; y++) {
    const cells = [];
    for (let x = 0; x < 8; x++) {
      const square = squareAt(x, y, perspective);
      const piece = shown[square];
      const isDark = (x + y) % 2 === 1;
      const hint = hintOrder.get(square);
      const isSelected = square === selectedSquare;
      const description = [
        square,
        describe(piece),
        isSelected ? "selected" : null,
        hint !== undefined ? (piece ? "can capture" : "can move here") : null,
        square === checkedSquare ? "in check" : null,
      ]
        .filter(Boolean)
        .join(", ");

      cells.push(
        <div
          key={square}
          data-square={square}
          role={isInteractive ? "gridcell" : undefined}
          aria-label={isInteractive ? description : undefined}
          tabIndex={isInteractive ? (square === focusSquare ? 0 : -1) : undefined}
          onFocus={isInteractive ? () => setCursor(square) : undefined}
          className="sc-sq"
          data-dark={isDark || undefined}
          data-grab={(piece && isInteractive && (canDrag?.(square, piece) ?? true)) || undefined}
          data-last={square === lastMoveFrom || square === lastMoveTo || undefined}
          data-selected={isSelected ? (selectionMuted ? "muted" : "true") : undefined}
          data-check={square === checkedSquare || undefined}
          data-target={square === hoveredSquare || undefined}
          style={{ ["--tx" as string]: x % 4, ["--ty" as string]: y % 4 }}
        >
          {preferences.coordinates && x === 0 ? (
            <span className="sc-coord" data-kind="rank" aria-hidden>
              {square[1]}
            </span>
          ) : null}
          {preferences.coordinates && y === 7 ? (
            <span className="sc-coord" data-kind="file" aria-hidden>
              {square[0]}
            </span>
          ) : null}
          {hint !== undefined ? (
            <span
              className="sc-hint"
              data-capture={piece ? "" : undefined}
              style={{ ["--delay" as string]: `${Math.round(hint * hintStep)}ms` }}
            />
          ) : null}
        </div>
      );
    }
    rows.push(
      <div key={y} role={isInteractive ? "row" : undefined} className="sc-row">
        {cells}
      </div>
    );
  }

  const renderPiece = (
    piece: { id: string; type: BoardPiece["type"]; color: BoardPiece["color"]; square: string },
    extra: Record<string, string | undefined>
  ) => {
    const { x, y } = visualCoords(piece.square, perspective);
    return (
      <div
        key={piece.id}
        className="sc-piece"
        data-square={piece.square}
        style={{ ["--x" as string]: x, ["--y" as string]: y }}
        {...extra}
      >
        <div className="sc-art">
          {/* eslint-disable-next-line @next/next/no-img-element -- small local SVGs, nothing to optimise */}
          <img src={getPieceSrc(preferences.pieces, piece)} alt="" draggable={false} />
        </div>
      </div>
    );
  };

  return (
    <div
      ref={boardRef}
      className="sc-board"
      data-interactive={isInteractive || undefined}
      data-ambient={ambient || undefined}
      role={isInteractive ? "grid" : "img"}
      aria-label={label}
      onKeyDown={isInteractive ? handleKeyDown : undefined}
      {...(isInteractive ? pointerHandlers : {})}
    >
      <div className="sc-grid">{rows}</div>

      {/* Re-created when the board flips, so pieces jump instead of crossing the board. */}
      <div key={perspective} className="sc-pieces" aria-hidden>
        {board.captured.map((piece) => (
          <div
            key={`x-${piece.id}`}
            className="sc-piece"
            data-captured=""
            data-instant=""
            style={(() => {
              const { x, y } = visualCoords(piece.square, perspective);
              return { ["--x" as string]: x, ["--y" as string]: y };
            })()}
            onAnimationEnd={() => removeCaptured(piece.id)}
          >
            <div className="sc-art">
              {/* eslint-disable-next-line @next/next/no-img-element -- small local SVGs */}
              <img src={getPieceSrc(preferences.pieces, piece)} alt="" draggable={false} />
            </div>
          </div>
        ))}
        {board.pieces.map((piece) =>
          renderPiece(piece, {
            "data-instant": piece.instant ? "" : undefined,
            "data-moved": piece.moved ? "" : undefined,
            "data-dragging": piece.square === draggingFrom ? "" : undefined,
            "data-mated": piece.square === matedSquare ? "" : undefined,
          })
        )}
      </div>

      {children}
    </div>
  );
}

export const ChessBoard = memo(ChessBoardImpl);
