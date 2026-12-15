import { ApiError } from "@/lib/api/client";

/**
 * Turns whatever went wrong into one plain sentence a player can act on.
 * Short, readable server messages pass through. Stack traces, raw
 * exceptions and developer hints never reach the screen.
 */
export function friendlyError(error: unknown, fallback: string): string {
  if (error instanceof ApiError && error.kind === "network") {
    return "Can’t reach SuperChess. Check your connection and try again.";
  }

  const message = error instanceof Error ? error.message : typeof error === "string" ? error : "";
  const clean = message.trim();

  const looksTechnical =
    !clean ||
    clean.length > 160 ||
    /\n|\bat [\w.<>]+\(|Exception|Npgsql|SQL|stack|npm run|localhost|undefined|null/i.test(clean);

  if (looksTechnical) return fallback;
  return /[.!?]$/.test(clean) ? clean : `${clean}.`;
}
