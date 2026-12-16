"use client";

import { Chess, type Move, type Square } from "chess.js";
import { useCallback, useEffect, useMemo, useReducer, useState } from "react";

import type { PieceColor, PromotionPiece } from "@/types/game";
import type { NotatedMove } from "@/utils/board/notation";

import { chooseBotMove, type BotLevel } from "./bot";

/**
 * A whole game in the browser: rules, clocks and the bot. Needs no account and no server.
 * The moves list is the one source of truth; the position, history and result derive from it.
 * The game is kept in this tab's storage, so a reload carries on where it was.
 */

export type OfflineSettings = {
  /** "bot": you against the bot. "human": two players sharing this device. */
  opponent: "bot" | "human";
  level: BotLevel;
  /** Your colour against the bot. */
  color: PieceColor;
  initialMs: number;
  incrementMs: number;
};

export type OfflineResult = {
  winner: PieceColor | null;
  reason: "checkmate" | "stalemate" | "repetition" | "insufficient" | "fifty" | "timeout" | "resignation";
};

type Clocks = { white: number; black: number };

type State = {
  moves: string[];
  clocks: Clocks;
  /** When the running clock started its current stretch; null while no clock runs. */
  turnStartedAt: number | null;
  result: OfflineResult | null;
};

type Action =
  | { type: "move"; from: string; to: string; promotion?: PromotionPiece; at: number }
  | { type: "flag"; color: PieceColor }
  | { type: "resign"; loser: PieceColor }
  | { type: "restart" };

type Saved = Omit<State, "turnStartedAt"> & { settings: OfflineSettings };

const STORAGE_KEY = "superchess.offline-game";

/** Forget the game kept in this tab, so the next one starts fresh. */
export function clearOfflineGame() {
  try {
    sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    // Storage can be unavailable (private mode); then there is nothing to clear.
  }
}

const side = (turn: "w" | "b"): PieceColor => (turn === "w" ? "white" : "black");
const other = (color: PieceColor): PieceColor => (color === "white" ? "black" : "white");

function replay(moves: string[]) {
  const game = new Chess();
  for (const san of moves) game.move(san);
  return game;
}

const PIECE_NAME: Record<string, string> = { p: "Pawn", n: "Knight", b: "Bishop", r: "Rook", q: "Queen", k: "King" };

function spoken(move: Move) {
  const parts: string[] = [];
  if (move.isKingsideCastle()) parts.push("Castles short");
  else if (move.isQueensideCastle()) parts.push("Castles long");
  else {
    parts.push(`${PIECE_NAME[move.piece]} ${move.captured ? "takes" : "to"} ${move.to}`);
    if (move.promotion) parts.push(`promotes to ${PIECE_NAME[move.promotion].toLowerCase()}`);
  }
  if (move.san.endsWith("#")) parts.push("checkmate");
  else if (move.san.endsWith("+")) parts.push("check");
  return parts.join(", ");
}

export function toNotated(history: Move[]): NotatedMove[] {
  return history.map((move) => ({
    san: move.san,
    spoken: spoken(move),
    color: side(move.color),
    from: move.from,
    to: move.to,
    fen: move.after,
  }));
}

function resultOf(game: Chess): OfflineResult | null {
  if (game.isCheckmate()) return { winner: other(side(game.turn())), reason: "checkmate" };
  if (game.isStalemate()) return { winner: null, reason: "stalemate" };
  if (game.isInsufficientMaterial()) return { winner: null, reason: "insufficient" };
  if (game.isThreefoldRepetition()) return { winner: null, reason: "repetition" };
  if (game.isDrawByFiftyMoves()) return { winner: null, reason: "fifty" };
  return null;
}

function fresh(settings: OfflineSettings): State {
  return { moves: [], clocks: { white: settings.initialMs, black: settings.initialMs }, turnStartedAt: null, result: null };
}

export function offlineReducer(settings: OfflineSettings) {
  return (state: State, action: Action): State => {
    switch (action.type) {
      case "move": {
        if (state.result) return state;
        const game = replay(state.moves);
        let made: Move;
        try {
          made = game.move({ from: action.from as Square, to: action.to as Square, promotion: action.promotion });
        } catch {
          return state;
        }
        const mover = side(made.color);
        // The clocks start once White has moved; until then nobody's time runs.
        const started = state.turnStartedAt !== null;
        const spent = started ? action.at - (state.turnStartedAt as number) : 0;
        const left = Math.max(0, state.clocks[mover] - spent) + (started ? settings.incrementMs : 0);
        return {
          moves: [...state.moves, made.san],
          clocks: { ...state.clocks, [mover]: left },
          turnStartedAt: action.at,
          result: resultOf(game),
        };
      }
      case "flag":
        if (state.result) return state;
        return {
          ...state,
          clocks: { ...state.clocks, [action.color]: 0 },
          result: { winner: other(action.color), reason: "timeout" },
        };
      case "resign":
        if (state.result) return state;
        return { ...state, result: { winner: other(action.loser), reason: "resignation" } };
      case "restart":
        return fresh(settings);
    }
  };
}

/** The saved game for these settings, if this tab has one. */
function restore(settings: OfflineSettings): State {
  try {
    const saved = JSON.parse(sessionStorage.getItem(STORAGE_KEY) ?? "null") as Saved | null;
    if (!saved || JSON.stringify(saved.settings) !== JSON.stringify(settings)) return fresh(settings);
    replay(saved.moves); // throws if the list is damaged
    // The clock resumes from where it stood.
    const turnStartedAt = !saved.result && saved.moves.length > 0 ? Date.now() : null;
    return { moves: saved.moves, clocks: saved.clocks, result: saved.result, turnStartedAt };
  } catch {
    return fresh(settings);
  }
}

/** Use in a component that renders in the browser only: it reads this tab's storage as it starts. */
export function useOfflineGame(settings: OfflineSettings) {
  const [reducer] = useState(() => offlineReducer(settings));
  const [state, dispatch] = useReducer(reducer, settings, restore);
  const [now, setNow] = useState(() => Date.now());

  const game = useMemo(() => replay(state.moves), [state.moves]);
  const history = useMemo(() => game.history({ verbose: true }), [game]);
  const moves = useMemo(() => toNotated(history), [history]);
  const turn = side(game.turn());
  const botColor: PieceColor | null = settings.opponent === "bot" ? other(settings.color) : null;

  // Keep the game in this tab's storage.
  useEffect(() => {
    const saved: Saved = { settings, moves: state.moves, clocks: state.clocks, result: state.result };
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(saved));
    } catch {
      // Private mode: the game still plays, it just won't survive a reload.
    }
  }, [settings, state.clocks, state.moves, state.result]);

  // The running clock ticks four times a second and falls when it reaches zero.
  const running = state.turnStartedAt !== null && !state.result ? turn : null;
  const { turnStartedAt } = state;
  const left = running ? state.clocks[running] : 0;
  useEffect(() => {
    if (!running || turnStartedAt === null) return;
    const id = window.setInterval(() => {
      const at = Date.now();
      setNow(at);
      if (left - (at - turnStartedAt) <= 0) dispatch({ type: "flag", color: running });
    }, 250);
    return () => window.clearInterval(id);
  }, [left, running, turnStartedAt]);

  const clocks: Clocks =
    running && turnStartedAt !== null
      ? { ...state.clocks, [running]: Math.max(0, state.clocks[running] - (now - turnStartedAt)) }
      : state.clocks;

  // The bot replies after a short pause, so its move can be seen arriving.
  const botThinking = !!botColor && turn === botColor && !state.result;
  const fen = game.fen();
  useEffect(() => {
    if (!botThinking) return;
    const id = window.setTimeout(
      () => {
        const choice = chooseBotMove(fen, settings.level);
        if (choice)
          dispatch({
            type: "move",
            from: choice.from,
            to: choice.to,
            promotion: choice.promotion as PromotionPiece | undefined,
            at: Date.now(),
          });
      },
      450 + Math.random() * 450
    );
    return () => window.clearTimeout(id);
  }, [botThinking, fen, settings.level]);

  const play = useCallback(
    (from: string, to: string, promotion?: PromotionPiece) => dispatch({ type: "move", from, to, promotion, at: Date.now() }),
    []
  );
  const resign = useCallback((loser: PieceColor) => dispatch({ type: "resign", loser }), []);
  const restart = useCallback(() => {
    clearOfflineGame();
    dispatch({ type: "restart" });
  }, []);

  /** Legal target squares for the piece on `square`. */
  const targetsFrom = useCallback(
    (square: string) => game.moves({ square: square as Square, verbose: true }).map((move) => move.to as string),
    [game]
  );
  const needsPromotion = useCallback(
    (from: string, to: string) =>
      game.moves({ square: from as Square, verbose: true }).some((move) => move.to === to && !!move.promotion),
    [game]
  );

  return {
    fen,
    history,
    moves,
    turn,
    inCheck: game.inCheck(),
    result: state.result,
    clocks,
    runningClock: running,
    botColor,
    botThinking,
    play,
    resign,
    restart,
    targetsFrom,
    needsPromotion,
  };
}
