"use client";

import { Chess, type Move } from "chess.js";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { useShellDialogs } from "@/components/app-shell/ShellDialogs";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { ChessBoard } from "@/features/game/components/board/ChessBoard";
import { GamePlayerBar } from "@/features/game/components/GamePlayerBar";
import { PromotionPicker } from "@/features/game/components/PromotionPicker";
import { GamePanel, type GameStatusLine } from "@/features/game/components/room/GamePanel";
import { GameLayout } from "@/features/game/components/room/GameRoomShell";
import { useGameSounds } from "@/features/game/sounds/GameSoundProvider";
import type { GameSoundName } from "@/features/game/sounds/gameSounds";
import type { PieceColor, PromotionPiece } from "@/types/game";
import type { BoardPiece } from "@/utils/board/position";
import { getBoardPositionFromGameState } from "@/utils/board/position";

import { useOfflineGame, type OfflineResult, type OfflineSettings } from "./useOfflineGame";

const COLOR_NAME: Record<PieceColor, string> = { white: "White", black: "Black" };

function soundsFor(move: Move, byYou: boolean): GameSoundName[] {
  if (move.san.endsWith("#")) return ["move-check", "game-end"];
  if (move.san.endsWith("+")) return ["move-check"];
  if (move.isKingsideCastle() || move.isQueensideCastle()) return ["castle"];
  if (move.promotion) return ["promote"];
  if (move.captured) return ["capture"];
  return [byYou ? "move-self" : "move-opponent"];
}

function kingSquare(fen: string, color: "w" | "b") {
  const board = new Chess(fen).board();
  for (const row of board) for (const square of row) if (square?.type === "k" && square.color === color) return square.square;
  return null;
}

function reasonLine(result: OfflineResult, names: Record<PieceColor, string>, lastSan?: string) {
  switch (result.reason) {
    case "checkmate":
      return lastSan ? `Checkmate with ${lastSan.replace("#", "")}.` : "Checkmate.";
    case "timeout":
      return `${names[result.winner === "white" ? "black" : "white"]} ran out of time.`;
    case "resignation":
      return `${names[result.winner === "white" ? "black" : "white"]} resigned.`;
    case "stalemate":
      return "Stalemate: no legal move, and not in check.";
    case "repetition":
      return "The same position came up three times.";
    case "insufficient":
      return "Neither side has enough pieces left to mate.";
    case "fifty":
      return "Fifty moves without a capture or a pawn move.";
  }
}

/** A game played entirely in this browser: against the bot, or two people sharing the device. */
export function OfflineGame({ settings }: { settings: OfflineSettings }) {
  const game = useOfflineGame(settings);
  const { user } = useAuth();
  const { openSettings } = useShellDialogs();
  const { playSounds, unlockSounds, playSound } = useGameSounds();

  const vsBot = settings.opponent === "bot";
  const you = user?.displayName?.trim() || "You";
  const names: Record<PieceColor, string> = vsBot
    ? { [settings.color]: you, [game.botColor!]: `SuperChess Bot, level ${settings.level}` } as Record<PieceColor, string>
    : { white: "White", black: "Black" };

  const [flipped, setFlipped] = useState(false);
  const baseView: PieceColor = vsBot ? settings.color : "white";
  const perspective: PieceColor = flipped ? (baseView === "white" ? "black" : "white") : baseView;

  const [viewing, setViewing] = useState<number | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [promotion, setPromotion] = useState<{ from: string; to: string; color: PieceColor } | null>(null);
  // The kind stays set while the dialog closes, so its words don't change as it fades out.
  const [confirm, setConfirm] = useState<{ open: boolean; kind: "resign" | "restart" }>({ open: false, kind: "resign" });
  const closeConfirm = () => setConfirm((current) => ({ ...current, open: false }));
  const pendingTapFrom = useRef<string | null>(null);

  const { play, needsPromotion, targetsFrom, turn } = game;
  const live = viewing === null;
  const yourTurn = !game.result && live && (vsBot ? game.turn === settings.color : true);
  const isPlayable = useCallback(
    (piece: BoardPiece | null | undefined) => !!piece && yourTurn && piece.color === game.turn,
    [game.turn, yourTurn]
  );

  const shownMove = viewing === null ? game.history.at(-1) : game.history[viewing];
  const shownFen = viewing === null ? game.fen : (game.moves[viewing]?.fen ?? game.fen);
  const position = useMemo(() => getBoardPositionFromGameState(shownFen), [shownFen]);
  const selectedPiece = selected ? position[selected] : null;
  const candidates = useMemo(
    () => (selected && isPlayable(selectedPiece) ? targetsFrom(selected) : []),
    [isPlayable, selected, selectedPiece, targetsFrom]
  );

  const shownTurn = new Chess(shownFen).turn();
  const shownInCheck = new Chess(shownFen).inCheck();
  const matedSquare = game.result?.reason === "checkmate" && live ? kingSquare(game.fen, game.fen.split(" ")[1] as "w" | "b") : null;
  const checkedSquare = shownInCheck ? kingSquare(shownFen, shownTurn) : null;

  // Sounds for every move, yours or the bot's, as it lands. The game-start sound when a game begins.
  const heard = useRef(-1);
  const historyLength = game.history.length;
  const lastMove = game.history.at(-1);
  useEffect(() => {
    if (heard.current === historyLength) return;
    const first = heard.current === -1;
    heard.current = historyLength;
    if (historyLength === 0) return playSound("game-start");
    if (first || !lastMove) return; // a restored game: no sound for the move already on the board
    const byYou = vsBot ? (lastMove.color === "w" ? "white" : "black") === settings.color : true;
    playSounds(soundsFor(lastMove, byYou));
  }, [historyLength, lastMove, playSound, playSounds, settings.color, vsBot]);
  const lastSpoken = game.moves.at(-1);
  const announcement = lastSpoken ? `${COLOR_NAME[lastSpoken.color]}: ${lastSpoken.spoken}` : "";

  const commit = useCallback(
    (from: string, to: string, promotionPiece?: PromotionPiece) => {
      play(from, to, promotionPiece);
      setSelected(null);
      setPromotion(null);
    },
    [play, setPromotion, setSelected]
  );

  const attempt = useCallback(
    (from: string, to: string) => {
      if (needsPromotion(from, to)) {
        setPromotion({ from, to, color: turn });
        return;
      }
      commit(from, to);
    },
    [commit, needsPromotion, setPromotion, turn]
  );

  // Taps and drags behave as in online games: see app/game/[id]/page.tsx.
  const onPiecePress = useCallback(
    (square: string, piece: BoardPiece) => {
      unlockSounds();
      const selectedOwn = isPlayable(selectedPiece);
      let tapFrom: string | null = null;
      if (selectedOwn && selected && selected !== square && !isPlayable(piece) && candidates.includes(square)) {
        tapFrom = selected;
      }
      if (selected === square) {
        pendingTapFrom.current = null;
        return false;
      }
      pendingTapFrom.current = tapFrom;
      setSelected(square);
      return tapFrom === null;
    },
    [candidates, isPlayable, selected, selectedPiece, unlockSounds]
  );

  const onSquareTap = useCallback(
    (square: string) => {
      unlockSounds();
      const tapFrom = pendingTapFrom.current;
      pendingTapFrom.current = null;
      if (tapFrom && isPlayable(position[tapFrom]) && targetsFrom(tapFrom).includes(square)) {
        attempt(tapFrom, square);
        return;
      }
      const clicked = position[square];
      if (selected && isPlayable(selectedPiece)) {
        if (square === selected) return setSelected(null);
        if (isPlayable(clicked)) return setSelected(square);
        if (candidates.includes(square)) return attempt(selected, square);
        return setSelected(null);
      }
      setSelected(clicked && selected !== square ? square : null);
    },
    [attempt, candidates, isPlayable, position, selected, selectedPiece, targetsFrom, unlockSounds]
  );

  const onDragEnd = useCallback(
    (from: string, releasedOn: string | null) => {
      unlockSounds();
      pendingTapFrom.current = null;
      const piece = position[from];
      if (!piece || !isPlayable(piece) || !releasedOn || releasedOn === from) {
        setSelected(piece ? from : null);
        return;
      }
      if (!targetsFrom(from).includes(releasedOn)) {
        playSound("illegal");
        setSelected(from);
        return;
      }
      attempt(from, releasedOn);
    },
    [attempt, isPlayable, playSound, position, targetsFrom, unlockSounds]
  );

  const canDrag = useCallback((_square: string, piece: BoardPiece) => isPlayable(piece), [isPlayable]);
  const flip = useCallback(() => setFlipped((value) => !value), []);

  // The result, once, as it happens.
  const announcedResult = useRef<OfflineResult | null>(null);
  useEffect(() => {
    if (!game.result || announcedResult.current === game.result) return;
    announcedResult.current = game.result;
    if (game.result.reason !== "checkmate") playSound("game-end");
  }, [game.result, playSound]);

  const lastSan = game.history.at(-1)?.san;
  const status: GameStatusLine = (() => {
    if (game.result) {
      const line = reasonLine(game.result, names, lastSan);
      if (!game.result.winner) return { title: "Draw", line };
      if (vsBot)
        return game.result.winner === settings.color
          ? { title: "You won", line, tone: "good" }
          : { title: "You lost", line, tone: "danger" };
      return { title: `${COLOR_NAME[game.result.winner]} wins`, line, tone: "good" };
    }
    const check = game.inCheck ? " Check!" : "";
    if (vsBot) {
      if (game.botThinking) return { title: "The bot is thinking", line: game.history.length ? `You played ${lastSan}.` : undefined };
      return {
        title: "Your move",
        line: (game.history.length ? `The bot played ${lastSan}.` : "You have White. Make the first move.") + check,
        tone: game.inCheck ? "danger" : "default",
      };
    }
    return {
      title: `${COLOR_NAME[game.turn]} to move`,
      line: (game.history.length ? `${COLOR_NAME[game.turn === "white" ? "black" : "white"]} played ${lastSan}.` : "Pass the device after each move.") + check,
      tone: game.inCheck ? "danger" : "default",
    };
  })();

  const statusActions = game.result ? (
    <>
      <Button
        variant="primary"
        onClick={() => {
          setViewing(null);
          game.restart();
          playSound("game-start");
        }}
      >
        Play again
      </Button>
      <ButtonLink href={`/play/ai${vsBot ? "" : "?opponent=human"}`} variant="secondary">
        Change setup
      </ButtonLink>
    </>
  ) : null;

  const actions = (
    <>
      {!game.result ? (
        <Button variant="secondary" className="flex-1" onClick={() => setConfirm({ open: true, kind: vsBot ? "resign" : "restart" })}>
          {vsBot ? "Resign" : "Start over"}
        </Button>
      ) : null}
      <Button variant="secondary" className="flex-1" onClick={flip} aria-keyshortcuts="F">
        Flip board
      </Button>
      <Button variant="secondary" className="flex-1" onClick={openSettings}>
        Settings
      </Button>
    </>
  );

  const bar = (color: PieceColor) => ({
    name: names[color],
    color,
    detail: vsBot ? (color === settings.color ? `You, ${color}` : `Bot, ${color}`) : COLOR_NAME[color],
    timeRemainingMs: game.clocks[color],
    isActive: game.runningClock === color,
    isYou: vsBot ? color === settings.color : true,
  });
  const top: PieceColor = perspective === "white" ? "black" : "white";

  const resultAnnouncement = game.result ? `${status.title}. ${status.line ?? ""}` : "";

  return (
    <>
      <GameLayout
        label={vsBot ? "Game against the bot" : "Game on this device"}
        top={<GamePlayerBar {...bar(top)} />}
        bottom={<GamePlayerBar {...bar(perspective)} />}
        board={
          <ChessBoard
            perspective={perspective}
            position={position}
            interactive={yourTurn}
            selectedSquare={live ? selected : null}
            selectionMuted={!!selected && !isPlayable(selectedPiece)}
            candidateSquares={live ? candidates : []}
            lastMoveFrom={shownMove?.from ?? null}
            lastMoveTo={shownMove?.to ?? null}
            checkedSquare={checkedSquare}
            matedSquare={matedSquare}
            pendingMove={promotion ? { from: promotion.from, to: promotion.to } : null}
            label={`Chessboard, ${perspective} at the bottom`}
            canDrag={canDrag}
            onPiecePress={onPiecePress}
            onSquareTap={onSquareTap}
            onDragEnd={onDragEnd}
            onFlip={flip}
          >
            {promotion ? (
              <PromotionPicker
                color={promotion.color}
                square={promotion.to}
                perspective={perspective}
                onSelect={(piece) => {
                  unlockSounds();
                  commit(promotion.from, promotion.to, piece);
                }}
                onCancel={() => setPromotion(null)}
              />
            ) : null}
          </ChessBoard>
        }
        panel={
          <GamePanel
            status={status}
            statusActions={statusActions}
            moves={game.moves}
            viewing={viewing}
            canReview={!!game.result}
            onView={setViewing}
            actions={actions}
          />
        }
      />

      <p className="sr-only" aria-live="polite">
        {[announcement, resultAnnouncement].filter(Boolean).join(". ")}
      </p>

      <Dialog
        open={confirm.open}
        onClose={closeConfirm}
        title={confirm.kind === "resign" ? "Resign this game?" : "Start over?"}
        description={confirm.kind === "resign" ? "The bot wins this one." : "This game ends and a new one starts."}
      >
        <div className="flex flex-wrap justify-end gap-2">
          <Button variant="secondary" onClick={closeConfirm} autoFocus>
            Keep playing
          </Button>
          <Button
            variant="danger"
            onClick={() => {
              if (confirm.kind === "resign") game.resign(settings.color);
              else {
                setViewing(null);
                game.restart();
              }
              closeConfirm();
            }}
          >
            {confirm.kind === "resign" ? "Resign" : "Start over"}
          </Button>
        </div>
      </Dialog>
    </>
  );
}
