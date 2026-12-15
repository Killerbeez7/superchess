"use client";

import Image from "next/image";
import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";

import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { ChoiceGroup, Switch } from "@/components/ui/fields";
import { AuthModal } from "@/features/auth/components/AuthModal";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { getPieceSrc, PIECE_SETS } from "@/features/game/pieces/pieceSets";
import { BOARD_OPTIONS, setPreference, THEME_OPTIONS } from "@/features/preferences/preferences";
import { usePreferenceEffects } from "@/features/preferences/usePreferences";

type ShellDialogs = {
  openSettings: () => void;
  openAccount: () => void;
};

const ShellContext = createContext<ShellDialogs | null>(null);

export function useShellDialogs() {
  const value = useContext(ShellContext);
  if (!value) throw new Error("useShellDialogs must be used inside ShellDialogsProvider.");
  return value;
}

const BOARD_SWATCH: Record<string, [string, string]> = {
  arena: ["oklch(0.86 0.032 92)", "oklch(0.52 0.072 128)"],
  walnut: ["oklch(0.845 0.045 82)", "oklch(0.53 0.06 64)"],
  slate: ["oklch(0.86 0.014 235)", "oklch(0.535 0.032 242)"],
  moss: ["oklch(0.875 0.033 108)", "oklch(0.53 0.055 138)"],
};

function Swatch({ board }: { board: string }) {
  const [light, dark] = BOARD_SWATCH[board];
  return (
    <span aria-hidden className="grid size-8 grid-cols-2 overflow-hidden rounded-[4px]">
      <span style={{ background: light }} />
      <span style={{ background: dark }} />
      <span style={{ background: dark }} />
      <span style={{ background: light }} />
    </span>
  );
}

function SettingsDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const preferences = usePreferenceEffects();

  return (
    <Dialog open={open} onClose={onClose} title="Settings" variant="sheet" width="30rem">
      <div className="grid gap-7">
        <ChoiceGroup
          legend="Theme"
          columns={3}
          value={preferences.theme}
          onChange={(value) => setPreference("theme", value)}
          choices={THEME_OPTIONS.map((option) => ({ value: option.id, label: option.label }))}
        />
        <ChoiceGroup
          legend="Board"
          columns={3}
          value={preferences.board}
          onChange={(value) => setPreference("board", value)}
          choices={BOARD_OPTIONS.map((option) => ({
            value: option.id,
            label: option.label,
            icon: <Swatch board={option.id} />,
          }))}
        />
        <ChoiceGroup
          legend="Pieces"
          columns={2}
          value={preferences.pieces}
          onChange={(value) => setPreference("pieces", value)}
          choices={PIECE_SETS.map((set) => ({
            value: set.id,
            label: set.label,
            description: set.credit,
            icon: (
              <span className="grid size-9 place-items-center rounded-[4px] bg-[var(--sc-board-light)]">
                <Image src={getPieceSrc(set.id, { type: "knight", color: "white" })} alt="" width={30} height={30} />
              </span>
            ),
          }))}
        />
        <div className="grid divide-y divide-line">
          <Switch
            label="Coordinates"
            description="Letters and numbers on the board edge"
            checked={preferences.coordinates}
            onChange={(value) => setPreference("coordinates", value)}
          />
          <Switch
            label="Move hints"
            description="Dots where the selected piece can go"
            checked={preferences.moveHints}
            onChange={(value) => setPreference("moveHints", value)}
          />
          <Switch
            label="Sound"
            checked={preferences.sound}
            onChange={(value) => setPreference("sound", value)}
          />
        </div>
        <Button variant="primary" onClick={onClose}>
          Done
        </Button>
      </div>
    </Dialog>
  );
}

function AccountDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { user, logoutUser } = useAuth();

  return (
    <Dialog open={open && !!user} onClose={onClose} title={user?.displayName ?? "Account"} description={user?.email}>
      <div className="flex flex-wrap gap-2">
        <Button
          variant="secondary"
          onClick={async () => {
            await logoutUser();
            onClose();
          }}
        >
          Sign out
        </Button>
        <Button variant="quiet" onClick={onClose}>
          Close
        </Button>
      </div>
    </Dialog>
  );
}

export function ShellDialogsProvider({ children }: { children: ReactNode }) {
  const { isAuthenticated } = useAuth();
  const [openDialog, setOpenDialog] = useState<"settings" | "account" | "signin" | null>(null);
  const close = useCallback(() => setOpenDialog(null), []);

  const value = useMemo<ShellDialogs>(
    () => ({
      openSettings: () => setOpenDialog("settings"),
      openAccount: () => setOpenDialog(isAuthenticated ? "account" : "signin"),
    }),
    [isAuthenticated]
  );

  return (
    <ShellContext.Provider value={value}>
      {children}
      <SettingsDialog open={openDialog === "settings"} onClose={close} />
      <AccountDialog open={openDialog === "account"} onClose={close} />
      <AuthModal
        isOpen={openDialog === "signin"}
        onClose={close}
        reason="Sign in to keep your games and settings on every device."
      />
    </ShellContext.Provider>
  );
}
