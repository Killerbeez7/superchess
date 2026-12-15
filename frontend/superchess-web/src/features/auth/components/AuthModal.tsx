"use client";

import { useState } from "react";
import clsx from "clsx";

import { Dialog } from "@/components/ui/Dialog";
import type { AuthResponse } from "@/features/auth/api/auth";
import { LoginForm } from "@/features/auth/components/LoginForm";
import { RegisterForm } from "@/features/auth/components/RegisterForm";

type AuthMode = "login" | "register";
export type { AuthMode };

export type AuthModalProps = {
  isOpen: boolean;
  onClose: () => void;
  initialMode?: AuthMode;
  onAuthenticated?: (session: AuthResponse) => void;
  reason?: string;
};

export function AuthModal({ isOpen, onClose, initialMode = "login", onAuthenticated, reason }: AuthModalProps) {
  const [mode, setMode] = useState<AuthMode>(initialMode);

  const handleAuthenticated = (session: AuthResponse) => {
    onAuthenticated?.(session);
    if (!onAuthenticated) onClose();
  };

  const tabs: { id: AuthMode; label: string }[] = [
    { id: "login", label: "Sign in" },
    { id: "register", label: "Create account" },
  ];

  return (
    <Dialog
      open={isOpen}
      onClose={onClose}
      variant="sheet"
      title={mode === "login" ? "Sign in" : "Create an account"}
      description={reason}
    >
      <div role="tablist" aria-label="Account" className="relative grid grid-cols-2 rounded-control bg-well p-1">
        <span
          aria-hidden
          className="absolute inset-y-1 left-1 w-[calc(50%-0.25rem)] rounded-[6px] bg-raised transition-transform duration-200 ease-enter"
          style={{ transform: mode === "register" ? "translateX(100%)" : undefined }}
        />
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={mode === tab.id}
            onClick={() => setMode(tab.id)}
            className={clsx(
              "relative min-h-10 pointer-coarse:min-h-11 rounded-[6px] font-semibold transition-colors duration-150",
              mode === tab.id ? "text-ink" : "text-ink-muted hover:text-ink"
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="mt-6" role="tabpanel">
        {mode === "login" ? (
          <LoginForm onSuccess={handleAuthenticated} />
        ) : (
          <RegisterForm onSuccess={handleAuthenticated} />
        )}
      </div>
    </Dialog>
  );
}
