"use client";

import type { ReactNode } from "react";

import { ShellDialogsProvider } from "@/components/app-shell/ShellDialogs";
import { Toaster } from "@/components/ui/toast";
import { AuthProvider } from "@/features/auth/hooks/useAuth";
import { GameSoundProvider } from "@/features/game/sounds/GameSoundProvider";

export function Providers({ children }: { children: ReactNode }) {
  return (
    <AuthProvider>
      <GameSoundProvider>
        <ShellDialogsProvider>
          {children}
          <Toaster />
        </ShellDialogsProvider>
      </GameSoundProvider>
    </AuthProvider>
  );
}
