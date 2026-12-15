"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useParams } from "next/navigation";

import { useShellDialogs } from "@/components/app-shell/ShellDialogs";
import { Button, ButtonLink } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { toast } from "@/components/ui/toast";
import { AuthModal } from "@/features/auth/components/AuthModal";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { ChessBoard } from "@/features/game/components/board/ChessBoard";
import { GamePlayerBar } from "@/features/game/components/GamePlayerBar";
import { PromotionPicker } from "@/features/game/components/PromotionPicker";
// components
import { GameLayout, Panel } from "@/features/game/components/room/GameRoomShell";
import { GamePanel, type GameStatusLine } from "@/features/game/components/room/GamePanel";
import { ONLINE_SETUP_HREF, PLAY_AI_SETUP_HREF } from "@/features/game/setupRoutes";
import { friendlyError } from "@/lib/friendlyError";
import { notateMoves } from "@/utils/board/notation";
// hooks
import { useGame } from "@/features/game/hooks/useGame";
import { useGameSession } from "@/features/game/hooks/useGameSession";
import { useGameRealtime } from "@/features/game/hooks/useGameRealtime";
import { useBoardSelection } from "@/features/game/hooks/useBoardSelection";
import { useGameActions } from "@/features/game/hooks/useGameActions";
import { useGameClocks } from "@/features/game/hooks/useGameClocks";
import { useGameAutoJoin } from "@/features/game/hooks/useGameAutoJoin";
import {
  useGameSounds,
  type GameSoundName,
} from "@/features/game/sounds/GameSoundProvider";
import {
  ACTIVE_GAME_PRELOAD_SOUNDS,
  JOIN_PRELOAD_SOUNDS,
} from "@/features/game/sounds/gameSounds";

import {
  getEnPassantSquareFromFen,
  getCandidateSquares,
  getCastlingRightsFromFen,
  getPieceAtSquare,
  isKingInCheck,
  pieceBelongsToColor,
  squareToCoords,
} from "@/utils/board/interactions";
import type { GameResponse, PieceColor, PromotionPiece } from "@/types/game";
import {
  clearGameMatchmakingSearch,
  hasGameMatchmakingSearch,
} from "@/lib/storage/gameSession";
import { getBoardPositionFromGameState } from "@/utils/board/position";
import type { BoardPiece, BoardPosition } from "@/utils/board/position";

function findKingSquare(position: BoardPosition, color: PieceColor) {
  return (
    Object.entries(position).find(([, piece]) => piece.type === "king" && piece.color === color)?.[0] ??
    null
  );
}

function getMoveSounds(
  previousGame: GameResponse | null,
  updatedGame: GameResponse,
  localColor?: PieceColor
): GameSoundName[] {
  const latestMove = updatedGame.moves[updatedGame.moves.length - 1];

  if (updatedGame.status === "completed") {
    return updatedGame.endReason === "checkmate"
      ? ["move-check", "game-end"]
      : ["game-end"];
  }

  const fallbackMoveSound =
    latestMove && localColor && latestMove.playerColor !== localColor
      ? "move-opponent"
      : "move-self";

  if (!previousGame || !latestMove) return [fallbackMoveSound];

  const previousPosition = getBoardPositionFromGameState(previousGame.currentFen);
  const updatedPosition = getBoardPositionFromGameState(updatedGame.currentFen);
  const movingPiece = getPieceAtSquare(previousPosition, latestMove.from);

  if (!movingPiece) return [fallbackMoveSound];

  const fromCoords = squareToCoords(latestMove.from);
  const toCoords = squareToCoords(latestMove.to);
  const targetPiece = getPieceAtSquare(previousPosition, latestMove.to);

  const isCastle =
    movingPiece.type === "king" && Math.abs(toCoords.col - fromCoords.col) === 2;

  if (isCastle) return ["castle"];

  const isPromotion =
    movingPiece.type === "pawn" &&
    (latestMove.to.endsWith("8") || latestMove.to.endsWith("1"));

  if (isPromotion) return ["promote"];

  if (isKingInCheck(updatedPosition, updatedGame.whoseTurn)) {
    return ["move-check"];
  }

  const isEnPassantCapture =
    movingPiece.type === "pawn" &&
    fromCoords.col !== toCoords.col &&
    !targetPiece &&
    getEnPassantSquareFromFen(previousGame.currentFen) === latestMove.to;

  const isCapture =
    (targetPiece && targetPiece.color !== movingPiece.color) || isEnPassantCapture;

  if (isCapture) return ["capture"];

  return [fallbackMoveSound];
}

function getOptimisticMoveSounds({
  currentFen,
  optimisticFen,
  from,
  to,
  promotion,
}: {
  currentFen?: string;
  optimisticFen: string;
  from: string;
  to: string;
  promotion?: PromotionPiece;
}): GameSoundName[] {
  if (!currentFen) return ["move-self"];

  const previousPosition = getBoardPositionFromGameState(currentFen);
  const updatedPosition = getBoardPositionFromGameState(optimisticFen);
  const movingPiece = getPieceAtSquare(previousPosition, from);

  if (!movingPiece) return ["move-self"];

  const fromCoords = squareToCoords(from);
  const toCoords = squareToCoords(to);
  const targetPiece = getPieceAtSquare(previousPosition, to);

  const isCastle =
    movingPiece.type === "king" && Math.abs(toCoords.col - fromCoords.col) === 2;

  if (isCastle) return ["castle"];

  const isPromotion =
    movingPiece.type === "pawn" && !!promotion && (to.endsWith("8") || to.endsWith("1"));

  if (isPromotion) return ["promote"];

  const checkedColor = movingPiece.color === "white" ? "black" : "white";

  if (isKingInCheck(updatedPosition, checkedColor)) {
    return ["move-check"];
  }

  const isEnPassantCapture =
    movingPiece.type === "pawn" &&
    fromCoords.col !== toCoords.col &&
    !targetPiece &&
    getEnPassantSquareFromFen(currentFen) === to;

  const isCapture =
    (targetPiece && targetPiece.color !== movingPiece.color) || isEnPassantCapture;

  return isCapture ? ["capture"] : ["move-self"];
}

function moveKey(from: string, to: string, color?: PieceColor) {
  return `${color ?? "unknown"}:${from}:${to}`;
}

function formatMatchmakingSubtitle(game: GameResponse) {
  const minutes = Math.round(game.initialClockMs / 60000);
  const type = game.timeControlType[0].toUpperCase() + game.timeControlType.slice(1);
  const rated = game.isRated ? "Rated" : "Casual";

  return `${minutes} min · ${type} · ${rated}`;
}

export default function GameDetailsPage() {
  const params = useParams();
  const gameId = Array.isArray(params.id) ? params.id[0] : params.id;
  const [optimisticFen, setOptimisticFen] = useState<string | null>(null);
  const [isFlipped, setIsFlipped] = useState(false);
  const [viewIndex, setViewIndex] = useState<number | null>(null);
  const { openSettings } = useShellDialogs();
  const [showStartOverlay, setShowStartOverlay] = useState(false);
  const [, setStartOverlayKey] = useState(0);
  const [isMatchmakingSearch, setIsMatchmakingSearch] = useState(false);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const pendingTapMoveFromRef = useRef<string | null>(null);
  const timeoutRefreshKeyRef = useRef<string | null>(null);
  const startOverlayTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hasPromptedJoinAuthRef = useRef(false);
  const optimisticSoundRef = useRef<{
    key: string;
    sounds: GameSoundName[];
  } | null>(null);

  const { game, setGame, isLoading, error, setError: setGameError, refresh } = useGame(gameId);

  // Same state as before; failures during play also show as a toast.
  const setError = useCallback(
    (message: string | null) => {
      setGameError(message);
      if (message) {
        toast({ message: friendlyError(message, "Something went wrong. Try that again."), tone: "error" });
      }
    },
    [setGameError]
  );
  const { session, saveSession } = useGameSession(gameId);
  const localPlayerColor = session?.color;
  const { user, accessToken, isReady: isAuthReady, isAuthenticated } = useAuth();
  const { whiteTimer, blackTimer, whiteTimeRemainingMs, blackTimeRemainingMs } =
    useGameClocks(game);

  const displayedFen = optimisticFen ?? game?.currentFen;

  const castlingRights = useMemo(
    () => getCastlingRightsFromFen(displayedFen),
    [displayedFen]
  );

  const {
    selectedSquare,
    setSelectedSquare,
    boardPosition,
    enPassantSquare,
    candidateSquares,
    lastMoveFrom,
    lastMoveTo,
  } = useBoardSelection(game, session, displayedFen);

  const currentTurnTimeRemainingMs =
    game?.whoseTurn === "white" ? whiteTimeRemainingMs : blackTimeRemainingMs;

  const timedOutColor =
    game?.status === "active" && currentTurnTimeRemainingMs <= 0 ? game.whoseTurn : null;

  const { playSound, playSounds, preloadSounds, prepareSounds, unlockSounds } =
    useGameSounds();

  useEffect(() => {
    if (!gameId) return;

    const id = window.setTimeout(() => {
      setIsMatchmakingSearch(hasGameMatchmakingSearch(gameId));
    }, 0);

    return () => window.clearTimeout(id);
  }, [gameId]);

  useEffect(() => {
    if (!gameId || !game || !isMatchmakingSearch || game.status === "waiting") return;

    clearGameMatchmakingSearch(gameId);

    const id = window.setTimeout(() => {
      setIsMatchmakingSearch(false);
    }, 0);

    return () => window.clearTimeout(id);
  }, [game?.status, gameId, isMatchmakingSearch]);

  const markStartOverlaySeen = useCallback((id: string) => {
    try {
      window.sessionStorage.setItem(`superchess.start-overlay.${id}`, "1");
    } catch {
      // Session storage can be unavailable in strict privacy modes.
    }
  }, []);

  const hasSeenStartOverlay = useCallback((id: string) => {
    try {
      return window.sessionStorage.getItem(`superchess.start-overlay.${id}`) === "1";
    } catch {
      return false;
    }
  }, []);

  const triggerStartOverlay = useCallback(() => {
    if (startOverlayTimeoutRef.current) {
      clearTimeout(startOverlayTimeoutRef.current);
    }

    setStartOverlayKey((key) => key + 1);
    setShowStartOverlay(true);
    startOverlayTimeoutRef.current = setTimeout(() => {
      setShowStartOverlay(false);
      startOverlayTimeoutRef.current = null;
    }, 1550);
  }, []);

  useEffect(() => {
    return () => {
      if (startOverlayTimeoutRef.current) {
        clearTimeout(startOverlayTimeoutRef.current);
      }
    };
  }, []);

  const handleIllegalMoveSound = useCallback(() => {
    optimisticSoundRef.current = null;
    playSound("illegal");
  }, [playSound]);

  const handleOptimisticMoveSound = useCallback(
    ({
      from,
      to,
      promotion,
      optimisticFen,
    }: {
      from: string;
      to: string;
      promotion?: PromotionPiece;
      optimisticFen: string;
    }) => {
      const sounds = getOptimisticMoveSounds({
        currentFen: game?.currentFen,
        optimisticFen,
        from,
        to,
        promotion,
      });

      optimisticSoundRef.current = {
        key: moveKey(from, to, localPlayerColor),
        sounds,
      };
      playSounds(sounds);
    },
    [game?.currentFen, localPlayerColor, playSounds]
  );

  const handleGameStartedSound = useCallback(() => {
    if (gameId) {
      markStartOverlaySeen(gameId);
    }

    triggerStartOverlay();
    void prepareSounds(["game-start"]).then(() => {
      playSound("game-start");
    });
  }, [gameId, markStartOverlaySeen, playSound, prepareSounds, triggerStartOverlay]);

  const handlePlayerJoined = useCallback(
    (updated: GameResponse) => {
      const startedGame = game?.status === "waiting" && updated.status === "active";

      setGame(updated);
      setOptimisticFen(null);

      if (startedGame) {
        markStartOverlaySeen(updated.id);
        triggerStartOverlay();
        playSound("game-start");
      }
    },
    [game?.status, markStartOverlaySeen, playSound, setGame, triggerStartOverlay]
  );

  const handleMovePlayed = useCallback(
    (updated: GameResponse) => {
      const latestMove = updated.moves[updated.moves.length - 1];
      const optimisticSound = optimisticSoundRef.current;
      const isOwnOptimisticConfirmation =
        !!latestMove &&
        !!localPlayerColor &&
        optimisticSound?.key ===
          moveKey(latestMove.from, latestMove.to, localPlayerColor);

      setGame(updated);
      setOptimisticFen(null);
      setSelectedSquare(null);

      if (isOwnOptimisticConfirmation) {
        optimisticSoundRef.current = null;

        if (updated.status === "completed") {
          const sounds =
            updated.endReason === "checkmate" &&
            !optimisticSound.sounds.includes("move-check")
              ? (["move-check", "game-end"] as GameSoundName[])
              : (["game-end"] as GameSoundName[]);

          playSounds(sounds, 280);
        }

        return;
      }

      const sounds = getMoveSounds(game, updated, localPlayerColor);
      playSounds(sounds);
    },
    [game, localPlayerColor, playSounds, setGame, setSelectedSquare]
  );

  const handleReconnected = useCallback(() => {
    void refresh({ silent: true });
  }, [refresh]);

  const { isConnected } = useGameRealtime({
    gameId,
    onPlayerJoined: handlePlayerJoined,
    onMovePlayed: handleMovePlayed,
    onReconnected: handleReconnected,
  });

  useEffect(() => {
    if (game?.status !== "active") return;

    const id = window.setTimeout(() => {
      preloadSounds(ACTIVE_GAME_PRELOAD_SOUNDS);
    }, 1000);

    return () => {
      window.clearTimeout(id);
    };
  }, [game?.status, preloadSounds]);

  const activeZeroMoveGameId =
    game?.status === "active" && game.moves.length === 0 ? game.id : null;

  useEffect(() => {
    if (!activeZeroMoveGameId) return;
    if (hasSeenStartOverlay(activeZeroMoveGameId)) return;

    markStartOverlaySeen(activeZeroMoveGameId);

    const id = window.setTimeout(() => {
      triggerStartOverlay();
    }, 0);

    return () => {
      window.clearTimeout(id);
    };
  }, [
    activeZeroMoveGameId,
    hasSeenStartOverlay,
    markStartOverlaySeen,
    triggerStartOverlay,
  ]);

  const {
    handleJoin,
    handleMoveAttempt,
    handlePromotionSelect,
    handlePromotionCancel,
    pendingPromotionMove,
    isJoining,
    isMakingMove,
    canInteractWithBoard,
  } = useGameActions({
    gameId,
    game,
    session,
    saveSession,
    setGame,
    setError,
    selectedSquare,
    setSelectedSquare,
    setOptimisticFen,
    boardPosition,
    enPassantSquare,
    canSubmitMove: !timedOutColor,
    onIllegalMove: handleIllegalMoveSound,
    onOptimisticMove: handleOptimisticMoveSound,
    onGameStarted: handleGameStartedSound,
  });

  const pendingBotColor: PieceColor | null =
    isMakingMove && session ? (session.color === "white" ? "black" : "white") : null;

  const pendingBotTurnStartedAt = useMemo(
    () => (pendingBotColor ? new Date().toISOString() : null),
    [pendingBotColor]
  );

  const pendingBotClockGame = useMemo(
    () =>
      game && pendingBotColor && pendingBotTurnStartedAt
        ? {
            ...game,
            whoseTurn: pendingBotColor,
            turnStartedAtUtc: pendingBotTurnStartedAt,
          }
        : null,
    [game, pendingBotColor, pendingBotTurnStartedAt]
  );

  const {
    whiteTimer: pendingWhiteTimer,
    blackTimer: pendingBlackTimer,
    whiteTimeRemainingMs: pendingWhiteTimeRemainingMs,
    blackTimeRemainingMs: pendingBlackTimeRemainingMs,
  } = useGameClocks(pendingBotClockGame);

  const handleJoinWithIdentity = useCallback(async () => {
    unlockSounds();

    if (!isAuthenticated || !user || !accessToken) {
      setError(null);
      setIsAuthModalOpen(true);
      return;
    }

    void prepareSounds(JOIN_PRELOAD_SOUNDS);
    await handleJoin();
  }, [
    accessToken,
    handleJoin,
    isAuthenticated,
    prepareSounds,
    setError,
    unlockSounds,
    user,
  ]);

  const handleAutoJoin = useCallback(() => handleJoin(), [handleJoin]);

  useGameAutoJoin({
    gameId,
    game,
    accessToken,
    isIdentityReady: isAuthReady,
    session,
    handleJoin: handleAutoJoin,
  });

  const handleAuthenticated = useCallback(() => {
    setIsAuthModalOpen(false);
    void prepareSounds(JOIN_PRELOAD_SOUNDS);
    void handleJoin();
  }, [handleJoin, prepareSounds]);

  const handleRefresh = useCallback(async () => {
    await refresh();
    setOptimisticFen(null);
    setSelectedSquare(null);
  }, [refresh, setSelectedSquare]);

  const timeoutRefreshKey =
    game && timedOutColor
      ? `${game.id}:${timedOutColor}:${game.turnStartedAtUtc ?? game.updatedAtUtc}`
      : null;

  useEffect(() => {
    if (!timeoutRefreshKey || timeoutRefreshKeyRef.current === timeoutRefreshKey) {
      return;
    }

    timeoutRefreshKeyRef.current = timeoutRefreshKey;
    void refresh({ silent: true });
  }, [refresh, timeoutRefreshKey]);

  const canUseBoardInput =
    !!game && !!session && game.status === "active" && !timedOutColor;

  const canMoveOwnPieces = canInteractWithBoard && !timedOutColor;

  const isOwnPlayablePiece = useCallback(
    (piece: BoardPiece | null) =>
      !!piece &&
      canMoveOwnPieces &&
      !!localPlayerColor &&
      pieceBelongsToColor(piece, localPlayerColor),
    [canMoveOwnPieces, localPlayerColor]
  );

  const handleBoardPiecePress = useCallback(
    (square: string, piece: BoardPiece) => {
      unlockSounds();

      const selectedPiece = selectedSquare
        ? getPieceAtSquare(boardPosition, selectedSquare)
        : null;
      const selectedOwnPlayable = isOwnPlayablePiece(selectedPiece);
      const pressedOwnPlayable = isOwnPlayablePiece(piece);
      let pendingTapMoveFrom: string | null = null;

      if (selectedOwnPlayable && selectedSquare !== square && !pressedOwnPlayable) {
        const candidates =
          selectedPiece && selectedSquare
            ? getCandidateSquares(
                boardPosition,
                selectedSquare,
                selectedPiece,
                enPassantSquare,
                castlingRights
              )
            : [];

        if (candidates.includes(square)) {
          pendingTapMoveFrom = selectedSquare;
        }
      }

      if (selectedSquare === square) {
        pendingTapMoveFromRef.current = null;
        return false;
      }

      pendingTapMoveFromRef.current = pendingTapMoveFrom;
      setSelectedSquare(square);
      return pendingTapMoveFrom === null;
    },
    [
      boardPosition,
      castlingRights,
      enPassantSquare,
      isOwnPlayablePiece,
      selectedSquare,
      setSelectedSquare,
      unlockSounds,
    ]
  );

  const handleBoardTap = useCallback(
    async (square: string) => {
      unlockSounds();

      const pendingTapMoveFrom = pendingTapMoveFromRef.current;
      pendingTapMoveFromRef.current = null;

      if (pendingTapMoveFrom) {
        const pendingPiece = getPieceAtSquare(boardPosition, pendingTapMoveFrom);

        if (pendingPiece && isOwnPlayablePiece(pendingPiece)) {
          const candidates = getCandidateSquares(
            boardPosition,
            pendingTapMoveFrom,
            pendingPiece,
            enPassantSquare,
            castlingRights
          );

          if (candidates.includes(square)) {
            await handleMoveAttempt(pendingTapMoveFrom, square);
            return;
          }
        }
      }

      const clickedPiece = getPieceAtSquare(boardPosition, square);
      const selectedPiece = selectedSquare
        ? getPieceAtSquare(boardPosition, selectedSquare)
        : null;
      const selectedOwnPlayable = isOwnPlayablePiece(selectedPiece);

      if (selectedOwnPlayable && selectedSquare && selectedPiece) {
        if (square === selectedSquare) {
          setSelectedSquare(null);
          return;
        }

        if (clickedPiece && isOwnPlayablePiece(clickedPiece)) {
          setSelectedSquare(square);
          return;
        }

        const candidates = getCandidateSquares(
          boardPosition,
          selectedSquare,
          selectedPiece,
          enPassantSquare,
          castlingRights
        );

        if (candidates.includes(square)) {
          await handleMoveAttempt(selectedSquare, square);
          return;
        }

        setSelectedSquare(null);
        return;
      }

      if (clickedPiece) {
        setSelectedSquare(selectedSquare === square ? null : square);
        return;
      }

      setSelectedSquare(null);
    },
    [
      boardPosition,
      castlingRights,
      enPassantSquare,
      handleMoveAttempt,
      isOwnPlayablePiece,
      selectedSquare,
      setSelectedSquare,
      unlockSounds,
    ]
  );

  const handleBoardDragEnd = useCallback(
    async (from: string, releasedOn: string | null) => {
      unlockSounds();

      pendingTapMoveFromRef.current = null;
      const sourcePiece = getPieceAtSquare(boardPosition, from);

      if (!sourcePiece) {
        setSelectedSquare(null);
        return;
      }

      if (!isOwnPlayablePiece(sourcePiece)) {
        setSelectedSquare(from);
        return;
      }

      if (!releasedOn || releasedOn === from) {
        setSelectedSquare(from);
        return;
      }

      const candidates = getCandidateSquares(
        boardPosition,
        from,
        sourcePiece,
        enPassantSquare,
        castlingRights
      );

      if (!candidates.includes(releasedOn)) {
        handleIllegalMoveSound();
        setSelectedSquare(from);
        return;
      }

      await handleMoveAttempt(from, releasedOn);
    },
    [
      boardPosition,
      castlingRights,
      enPassantSquare,
      handleIllegalMoveSound,
      handleMoveAttempt,
      isOwnPlayablePiece,
      setSelectedSquare,
      unlockSounds,
    ]
  );

  const canJoinAsBlack = !!game && !game.blackPlayer && game.status === "waiting";
  const canTakeBlackSeat = canJoinAsBlack && !session;

  useEffect(() => {
    if (
      !canTakeBlackSeat ||
      !isAuthReady ||
      isAuthenticated ||
      hasPromptedJoinAuthRef.current
    ) {
      return;
    }

    hasPromptedJoinAuthRef.current = true;
    setIsAuthModalOpen(true);
  }, [canTakeBlackSeat, isAuthReady, isAuthenticated]);

  const activeTurnColor = pendingBotColor ?? game?.whoseTurn;
  const isLive = game?.status === "active" && !timedOutColor;
  const isWhiteTurn = isLive && activeTurnColor === "white";
  const isBlackTurn = isLive && activeTurnColor === "black";
  const whitePlayerName = game?.whitePlayer.displayName ?? "White";
  const blackPlayerName = game?.blackPlayer?.displayName ?? "Open seat";
  const naturalPerspective: PieceColor = localPlayerColor ?? "white";
  const boardPerspective: PieceColor = isFlipped
    ? naturalPerspective === "white"
      ? "black"
      : "white"
    : naturalPerspective;

  const displayedWhiteTimer =
    pendingBotColor === "white" ? pendingWhiteTimer : whiteTimer;
  const displayedBlackTimer =
    pendingBotColor === "black" ? pendingBlackTimer : blackTimer;
  const displayedWhiteTimeRemainingMs =
    pendingBotColor === "white" ? pendingWhiteTimeRemainingMs : whiteTimeRemainingMs;
  const displayedBlackTimeRemainingMs =
    pendingBotColor === "black" ? pendingBlackTimeRemainingMs : blackTimeRemainingMs;

  // Display only: standard notation and the positions for reviewing moves.
  const notated = useMemo(
    () => notateMoves(game?.moves ?? [], game?.currentFen),
    [game?.moves, game?.currentFen]
  );
  const canReview = notated.length > 0 && notated.every((move) => move.fen);
  const [seenMoveCount, setSeenMoveCount] = useState(notated.length);
  if (seenMoveCount !== notated.length) {
    // A new move always brings the board back to the live position.
    setSeenMoveCount(notated.length);
    setViewIndex(null);
  }
  const reviewMove = viewIndex !== null ? notated[viewIndex] : null;
  const reviewFen = reviewMove?.fen ?? null;
  const reviewPosition = useMemo(
    () => (reviewFen ? getBoardPositionFromGameState(reviewFen) : null),
    [reviewFen]
  );
  const shownPosition = reviewPosition ?? boardPosition;
  const shownFen = reviewFen ?? displayedFen;
  const sideToMove: PieceColor = shownFen?.split(" ")[1] === "b" ? "black" : "white";
  const lastNotated = notated[notated.length - 1] ?? null;

  const isEnded = !!game && (game.status === "completed" || !!timedOutColor);
  const winnerColor: PieceColor | null = !game
    ? null
    : game.status === "completed"
      ? game.winnerColor
      : timedOutColor
        ? timedOutColor === "white"
          ? "black"
          : "white"
        : null;
  const endReason = game?.status === "completed" ? game.endReason : timedOutColor ? "timeout" : null;
  const checkedSquare = isKingInCheck(shownPosition, sideToMove)
    ? findKingSquare(shownPosition, sideToMove)
    : null;
  const matedSquare =
    !reviewPosition && endReason === "checkmate" && winnerColor
      ? findKingSquare(boardPosition, winnerColor === "white" ? "black" : "white")
      : null;

  const nameOf = (color: PieceColor) => (color === "white" ? whitePlayerName : blackPlayerName);
  const opponentColor: PieceColor | null = localPlayerColor
    ? localPlayerColor === "white"
      ? "black"
      : "white"
    : null;

  const status: GameStatusLine = (() => {
    if (!game) return { title: "Loading game" };
    if (isEnded) {
      const title = winnerColor
        ? localPlayerColor
          ? winnerColor === localPlayerColor
            ? "You won"
            : "You lost"
          : `${nameOf(winnerColor)} won`
        : "Draw";
      const line =
        endReason === "checkmate"
          ? `Checkmate${lastNotated ? ` with ${lastNotated.san.replace("#", "")}` : ""}.`
          : endReason === "timeout" && winnerColor
            ? `${nameOf(winnerColor === "white" ? "black" : "white")} ran out of time.`
            : endReason === "stalemate"
              ? "Stalemate: no legal moves and no check."
              : "The game is over.";
      return { title, line, tone: winnerColor && winnerColor === localPlayerColor ? "good" : "default" };
    }
    if (game.status === "abandoned") return { title: "Game abandoned", line: "This game was not finished." };
    if (game.status === "waiting") {
      if (canTakeBlackSeat) return { title: "A seat is open", line: "Join as Black and the game starts." };
      if (session?.color === "white") {
        return {
          title: isMatchmakingSearch ? "Finding an opponent" : "Waiting for an opponent",
          line: isMatchmakingSearch
            ? `Looking for someone who wants ${formatMatchmakingSubtitle(game)}.`
            : "Send the link below. The game starts when someone joins.",
        };
      }
      return { title: "Waiting for players" };
    }
    if (reviewMove) {
      return { title: `Move ${viewIndex! + 1}`, line: `${reviewMove.color === "white" ? "White" : "Black"} played ${reviewMove.san}.` };
    }
    if (!localPlayerColor) {
      return { title: `${activeTurnColor === "black" ? "Black" : "White"} to move`, line: lastNotated ? `Last move ${lastNotated.san}.` : undefined };
    }
    if (activeTurnColor === localPlayerColor) {
      if (checkedSquare) return { title: "Check", line: "Your king is under attack. Your move.", tone: "danger" };
      return {
        title: "Your move",
        line: lastNotated && opponentColor ? `${nameOf(opponentColor)} played ${lastNotated.san}.` : `You have the ${localPlayerColor} pieces.`,
      };
    }
    return {
      title: pendingBotColor ? "Bot is thinking" : `${opponentColor ? nameOf(opponentColor) : "Opponent"} to move`,
      line: lastNotated ? `You played ${lastNotated.san}.` : undefined,
    };
  })();

  const announcement = [
    lastNotated ? `${lastNotated.color === "white" ? "White" : "Black"}: ${lastNotated.spoken}.` : "",
    isEnded || checkedSquare ? `${status.title}. ${status.line ?? ""}` : "",
  ].join(" ");

  const canDrag = useCallback(
    (_square: string, piece: BoardPiece) => isOwnPlayablePiece(piece),
    [isOwnPlayablePiece]
  );
  const selectionMuted = !!selectedSquare && !isOwnPlayablePiece(boardPosition[selectedSquare] ?? null);
  const pendingFrom = pendingPromotionMove?.from;
  const pendingTo = pendingPromotionMove?.to;
  const pendingMove = useMemo(
    () => (pendingFrom && pendingTo ? { from: pendingFrom, to: pendingTo } : null),
    [pendingFrom, pendingTo]
  );
  const flipBoard = useCallback(() => setIsFlipped((flipped) => !flipped), []);

  const inviteUrl = typeof window !== "undefined" && game ? `${window.location.origin}/game/${game.id}` : "";
  const copyInvite = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(inviteUrl);
      toast({ message: "Invite link copied" });
    } catch {
      toast({ message: "Couldn’t copy. Select the link and copy it instead.", tone: "error" });
    }
  }, [inviteUrl]);
  const shareInvite = useCallback(async () => {
    try {
      await navigator.share({ title: "Play me on SuperChess", url: inviteUrl });
    } catch {
      // Closing the share sheet is not an error.
    }
  }, [inviteUrl]);

  const timeControl = game
    ? `${Math.round(game.initialClockMs / 60000)}+${Math.round(game.incrementMs / 1000)}`
    : "5+0";
  const newGameHref = `${game?.kind === "bot" ? PLAY_AI_SETUP_HREF : ONLINE_SETUP_HREF}?timeControl=${encodeURIComponent(timeControl)}`;

  const playerView = (color: PieceColor) => ({
    name: color === "white" ? whitePlayerName : blackPlayerName,
    color,
    detail:
      color === localPlayerColor
        ? `You, ${color}`
        : (color === "white" ? game?.whitePlayer : game?.blackPlayer)?.isBot
          ? `Bot, ${color}`
          : undefined,
    timer: color === "white" ? displayedWhiteTimer : displayedBlackTimer,
    timeRemainingMs: !game || (color === "black" && !game.blackPlayer)
      ? undefined
      : color === "white"
        ? displayedWhiteTimeRemainingMs
        : displayedBlackTimeRemainingMs,
    isActive: color === "white" ? isWhiteTurn : isBlackTurn,
    isYou: color === localPlayerColor,
    entering: showStartOverlay,
    action:
      color === "black" && canTakeBlackSeat && isAuthReady ? (
        <Button variant="primary" onClick={handleJoinWithIdentity} disabled={isJoining} className="min-h-10 px-3">
          {isJoining ? "Joining" : "Join"}
        </Button>
      ) : null,
  });

  const topColor: PieceColor = boardPerspective === "white" ? "black" : "white";
  const bottomColor: PieceColor = boardPerspective;

  if (isLoading || !game) {
    const failed = !isLoading && !game;
    const notFound = failed && /not found/i.test(error ?? "");

    return (
      <GameLayout
        label="Game"
        top={<div className="h-12" />}
        bottom={<div className="h-12" />}
        board={
          failed ? (
            <div className="grid aspect-square place-items-center rounded-panel bg-surface">
              <EmptyState
                art={notFound ? "not-found" : "offline"}
                title={notFound ? "This game doesn’t exist" : "Couldn’t load this game"}
                action={
                  <div className="flex flex-wrap justify-center gap-2">
                    {!notFound ? (
                      <Button variant="primary" onClick={() => void handleRefresh()}>
                        Try again
                      </Button>
                    ) : null}
                    <ButtonLink href="/play" variant="secondary">
                      Go to the lobby
                    </ButtonLink>
                  </div>
                }
              >
                {notFound
                  ? "The link may be mistyped, or the room was never started."
                  : "Check your connection. Your game is safe on the server."}
              </EmptyState>
            </div>
          ) : (
            <div className="skeleton aspect-square" aria-label="Loading game" />
          )
        }
        panel={
          <Panel>
            <div className="grid gap-3 p-6">
              <div className="skeleton h-8 w-2/3" />
              <div className="skeleton h-5 w-1/2" />
            </div>
          </Panel>
        }
      />
    );
  }

  const isPlayer = !!localPlayerColor;
  const isWaitingOwner = game.status === "waiting" && session?.color === "white" && !game.blackPlayer;

  const statusActions = isEnded ? (
    <>
      <ButtonLink href={newGameHref} variant="primary">
        New game
      </ButtonLink>
      {canReview ? (
        <Button variant="secondary" onClick={() => setViewIndex(0)}>
          Review moves
        </Button>
      ) : null}
    </>
  ) : isWaitingOwner && !isMatchmakingSearch ? (
    <div className="grid w-full gap-2">
      <p className="truncate rounded-control bg-well px-3 py-2.5 text-small text-ink-muted" title={inviteUrl}>
        {inviteUrl}
      </p>
      <div className="flex flex-wrap gap-2">
        <Button variant="primary" onClick={() => void copyInvite()}>
          Copy invite link
        </Button>
        {typeof navigator !== "undefined" && "share" in navigator ? (
          <Button variant="secondary" onClick={() => void shareInvite()}>
            Share
          </Button>
        ) : null}
      </div>
      <p className="text-small text-ink-muted">Your room stays in the lobby for 15 minutes.</p>
    </div>
  ) : null;

  const actions = (
    <>
      <Button variant="secondary" className="flex-1" onClick={flipBoard} aria-keyshortcuts="F">
        Flip board
      </Button>
      <Button variant="secondary" className="flex-1" onClick={openSettings}>
        Settings
      </Button>
      {!isPlayer || isEnded || game.status === "waiting" ? (
        <ButtonLink href="/play" variant="quiet" className="flex-1">
          Lobby
        </ButtonLink>
      ) : null}
    </>
  );

  return (
    <>
      <GameLayout
        label="Game"
        top={<GamePlayerBar {...playerView(topColor)} />}
        bottom={<GamePlayerBar {...playerView(bottomColor)} />}
        board={
          <ChessBoard
            perspective={boardPerspective}
            position={shownPosition}
            interactive={canUseBoardInput && !reviewPosition}
            selectedSquare={reviewPosition ? null : selectedSquare}
            selectionMuted={selectionMuted}
            candidateSquares={candidateSquares}
            lastMoveFrom={reviewMove?.from ?? lastMoveFrom}
            lastMoveTo={reviewMove?.to ?? lastMoveTo}
            checkedSquare={checkedSquare}
            matedSquare={matedSquare}
            pendingMove={pendingMove}
            label={`Chessboard, ${boardPerspective} at the bottom`}
            canDrag={canDrag}
            onPiecePress={handleBoardPiecePress}
            onSquareTap={handleBoardTap}
            onDragEnd={handleBoardDragEnd}
            onFlip={flipBoard}
          >
            {pendingPromotionMove && canUseBoardInput ? (
              <PromotionPicker
                color={pendingPromotionMove.color}
                square={pendingPromotionMove.to}
                perspective={boardPerspective}
                onSelect={(promotion) => {
                  unlockSounds();
                  void handlePromotionSelect(promotion);
                }}
                onCancel={handlePromotionCancel}
              />
            ) : null}
          </ChessBoard>
        }
        panel={
          <GamePanel
            status={status}
            statusActions={statusActions}
            moves={notated}
            viewing={viewIndex}
            canReview={canReview}
            onView={setViewIndex}
            actions={actions}
            reconnecting={!isConnected && game.status !== "completed"}
          />
        }
      />

      <p className="sr-only" aria-live="polite">
        {announcement}
      </p>

      <AuthModal
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
        onAuthenticated={handleAuthenticated}
        reason="Sign in to take the open seat."
      />
    </>
  );
}
