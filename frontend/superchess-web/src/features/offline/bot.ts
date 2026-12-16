import { Chess, type Move, type PieceSymbol } from "chess.js";

/**
 * The SuperChess bot, run in the browser. A port of the server bot in
 * backend/SuperChess.Api/Services/Bots, with the same scores and weights:
 *
 * Level 1: the best of a few immediate moves, avoiding obvious hanging pieces.
 * Level 2: also looks at the opponent's strongest reply.
 * Level 3: also weighs material and loose pieces after the move, and always plays its best.
 */
export type BotLevel = 1 | 2 | 3;

const CHECKMATE = 1_000_000;
const STALEMATE = -5_000;
const CHECK_BONUS = 35;
const CENTER_BONUS = 12;
const DEVELOPMENT_BONUS = 10;
const UNIT = 100;
const CENTER = new Set(["d4", "e4", "d5", "e5"]);
const MINOR_HOMES = new Set(["b1", "g1", "c1", "f1", "b8", "g8", "c8", "f8"]);
const POOL = 3;

const VALUE: Record<PieceSymbol, number> = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };

type Outcome = { check: boolean; mate: boolean; stalemate: boolean };

/** Plays the move, reads what it did, and takes it back. */
function outcomeOf(game: Chess, move: Move): Outcome {
  game.move(move);
  const outcome = { check: game.inCheck(), mate: game.isCheckmate(), stalemate: game.isStalemate() };
  game.undo();
  return outcome;
}

function immediate(game: Chess, move: Move, outcome = outcomeOf(game, move)) {
  if (outcome.mate) return CHECKMATE;
  if (outcome.stalemate) return STALEMATE;
  let score = 0;
  // As on the server, only a piece standing on the target square counts, so en passant scores nothing.
  if (move.captured && !move.isEnPassant()) score += VALUE[move.captured] * UNIT;
  if (outcome.check) score += CHECK_BONUS;
  if (move.promotion) score += VALUE[move.promotion] * UNIT;
  if (CENTER.has(move.to)) score += CENTER_BONUS;
  if ((move.piece === "n" || move.piece === "b") && MINOR_HOMES.has(move.from)) score += DEVELOPMENT_BONUS;
  return score;
}

/** The immediate score, less a penalty if the moved piece can simply be taken. */
function withSafety(game: Chess, move: Move, outcome: Outcome) {
  const score = immediate(game, move, outcome);
  if (outcome.mate || outcome.stalemate) return score;
  const moved = move.promotion ? VALUE[move.promotion] : VALUE[move.piece];
  if (moved <= 1) return score;
  game.move(move);
  const takeable = game.moves({ verbose: true }).some((reply) => reply.to === move.to);
  game.undo();
  return takeable ? score - moved * 80 : score;
}

/** After the move: the best immediate score among the opponent's replies. */
function bestReply(game: Chess, move: Move) {
  game.move(move);
  const replies = game.moves({ verbose: true });
  let best = replies.length ? -Infinity : 0;
  for (const reply of replies) best = Math.max(best, immediate(game, reply));
  game.undo();
  return best;
}

/** Material for `side`, less the strongest threat on each of its loose pieces. Expects the opponent to move. */
function positionFor(game: Chess, side: "w" | "b") {
  let score = 0;
  for (const row of game.board())
    for (const square of row) if (square) score += (square.color === side ? 1 : -1) * VALUE[square.type] * UNIT;

  const threats = new Map<string, number>();
  for (const capture of game.moves({ verbose: true })) {
    if (!capture.captured || capture.isEnPassant()) continue;
    const taken = VALUE[capture.captured];
    if (taken <= 1) continue;
    const threat = taken * UNIT - VALUE[capture.piece] * 25;
    threats.set(capture.to, Math.max(threats.get(capture.to) ?? -Infinity, threat));
  }
  for (const threat of threats.values()) score -= threat;
  return score;
}

function score(game: Chess, move: Move, level: BotLevel, side: "w" | "b") {
  const outcome = outcomeOf(game, move);
  if (outcome.mate) return CHECKMATE;
  if (outcome.stalemate) return STALEMATE;
  let total = withSafety(game, move, outcome);
  if (level === 1) return total;

  if (level === 3) {
    game.move(move);
    total += Math.round(positionFor(game, side) * 0.8);
    game.undo();
  }
  return total - Math.round(bestReply(game, move) * (level === 3 ? 1.15 : 0.85));
}

/** Picks the bot's move in this position, or null when it has none. */
export function chooseBotMove(fen: string, level: BotLevel, random: () => number = Math.random): Move | null {
  const game = new Chess(fen);
  const moves = game.moves({ verbose: true });
  if (moves.length === 0) return null;

  const side = game.turn();
  const ranked = moves
    .map((move) => ({ move, score: score(game, move, level, side) }))
    .sort((a, b) => b.score - a.score);

  if (level === 3) return ranked[0].move;
  const pool = ranked.slice(0, Math.min(POOL, ranked.length));
  return pool[Math.floor(random() * pool.length)].move;
}
