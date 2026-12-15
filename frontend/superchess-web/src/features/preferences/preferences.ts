import { DEFAULT_PIECE_SET, PIECE_SETS, type PieceSetId } from "@/features/game/pieces/pieceSets";

export type ThemePreference = "system" | "dark" | "light";
export type BoardTheme = "arena" | "walnut" | "slate" | "moss";

export type Preferences = {
  theme: ThemePreference;
  board: BoardTheme;
  pieces: PieceSetId;
  coordinates: boolean;
  moveHints: boolean;
  sound: boolean;
};

export const DEFAULT_PREFERENCES: Preferences = {
  theme: "dark",
  board: "arena",
  pieces: DEFAULT_PIECE_SET,
  coordinates: true,
  moveHints: true,
  sound: true,
};

export const THEME_OPTIONS: { id: ThemePreference; label: string }[] = [
  { id: "dark", label: "Dark" },
  { id: "light", label: "Light" },
  { id: "system", label: "Match device" },
];

export const BOARD_OPTIONS: { id: BoardTheme; label: string }[] = [
  { id: "arena", label: "Arena" },
  { id: "walnut", label: "Walnut" },
  { id: "slate", label: "Slate" },
  { id: "moss", label: "Moss" },
];

export const STORAGE_KEY = "superchess.preferences";

const listeners = new Set<() => void>();
let cached: Preferences = DEFAULT_PREFERENCES;
let cachedRaw: string | null | undefined;
// Keeps changes for this visit when storage is blocked.
let unsaved: Preferences | null = null;

function parse(raw: string | null): Preferences {
  if (!raw) return DEFAULT_PREFERENCES;

  try {
    const value = JSON.parse(raw) as Partial<Preferences>;
    const pick = <T>(candidate: unknown, allowed: readonly T[], fallback: T) =>
      allowed.includes(candidate as T) ? (candidate as T) : fallback;
    const flag = (candidate: unknown, fallback: boolean) =>
      typeof candidate === "boolean" ? candidate : fallback;

    return {
      theme: pick(value.theme, THEME_OPTIONS.map((o) => o.id), DEFAULT_PREFERENCES.theme),
      board: pick(value.board, BOARD_OPTIONS.map((o) => o.id), DEFAULT_PREFERENCES.board),
      pieces: pick(value.pieces, PIECE_SETS.map((s) => s.id), DEFAULT_PREFERENCES.pieces),
      coordinates: flag(value.coordinates, DEFAULT_PREFERENCES.coordinates),
      moveHints: flag(value.moveHints, DEFAULT_PREFERENCES.moveHints),
      sound: flag(value.sound, DEFAULT_PREFERENCES.sound),
    };
  } catch {
    return DEFAULT_PREFERENCES;
  }
}

export function getPreferences(): Preferences {
  if (unsaved) return unsaved;

  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(STORAGE_KEY);
  } catch {
    return DEFAULT_PREFERENCES;
  }

  // Same object while storage is unchanged, so React does not re-render.
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    cached = parse(raw);
  }

  return cached;
}

export function getServerPreferences() {
  return DEFAULT_PREFERENCES;
}

export function setPreference<K extends keyof Preferences>(key: K, value: Preferences[K]) {
  const next = { ...getPreferences(), [key]: value };

  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    unsaved = null;
  } catch {
    unsaved = next;
  }

  applyPreferences(next);
  listeners.forEach((listener) => listener());
}

export function subscribeToPreferences(listener: () => void) {
  listeners.add(listener);
  const onStorage = (event: StorageEvent) => {
    if (event.key !== STORAGE_KEY) return;
    applyPreferences(getPreferences());
    listener();
  };
  window.addEventListener("storage", onStorage);

  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

export function resolveTheme(theme: ThemePreference): "dark" | "light" {
  if (theme !== "system") return theme;
  return window.matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark";
}

export function applyPreferences(preferences: Preferences) {
  const root = document.documentElement;
  root.dataset.theme = resolveTheme(preferences.theme);
  root.dataset.board = preferences.board;
}

/**
 * Runs in <head> before the page paints, so a light-theme player never sees a
 * dark flash. It repeats the storage key and defaults above on purpose.
 */
export const PREFERENCES_BOOT_SCRIPT = `(function(){try{var p=JSON.parse(localStorage.getItem(${JSON.stringify(
  STORAGE_KEY
)})||"{}");var t=p.theme||"dark";if(t==="system")t=matchMedia("(prefers-color-scheme: light)").matches?"light":"dark";if(t==="light"||t==="dark")document.documentElement.dataset.theme=t;if(p.board==="walnut"||p.board==="slate"||p.board==="moss")document.documentElement.dataset.board=p.board}catch(e){}})()`;
