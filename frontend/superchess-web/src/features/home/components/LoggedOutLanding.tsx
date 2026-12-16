"use client";

import { useCallback, useState } from "react";

import { Button, ButtonLink } from "@/components/ui/Button";
import { AuthModal } from "@/features/auth/components/AuthModal";
import type { AuthMode } from "@/features/auth/components/AuthModal";
import { AmbientBoard } from "@/features/home/components/AmbientBoard";

const MODES: { label: string; soon?: boolean }[] = [
  { label: "Quick match" },
  { label: "Private rooms" },
  { label: "Bot practice" },
  { label: "Two players, one device" },
  { label: "Battlegrounds", soon: true },
];

export function LoggedOutLanding() {
  const [authMode, setAuthMode] = useState<AuthMode>("register");
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);

  const openAuth = useCallback((mode: AuthMode) => {
    setAuthMode(mode);
    setIsAuthModalOpen(true);
  }, []);

  return (
    <main id="main" className="mx-auto w-full max-w-6xl px-4 py-10 lg:px-10 lg:py-16 xl:grid xl:min-h-dvh xl:content-center xl:py-12">
      <section className="grid items-center gap-10 xl:grid-cols-[minmax(0,1fr)_minmax(0,28rem)] xl:gap-16">
        <div className="sc-on-scene">
          <p className="sc-eyebrow">Online chess arena</p>
          <h1 className="mt-4 font-display text-hero font-semibold tracking-[-0.02em] [text-wrap:balance]">
            Every game is a battle.
          </h1>
          <p className="mt-5 max-w-[40ch] text-lead text-ink-muted">Play the bot or a friend right now. No account needed.</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <ButtonLink href="/play/ai" variant="primary">
              Play now
            </ButtonLink>
            <Button variant="secondary" onClick={() => openAuth("login")}>
              Sign in to play online
            </Button>
          </div>
          <ul className="mt-12 flex flex-wrap gap-x-5 gap-y-2 text-small font-semibold text-ink-muted" aria-label="Modes">
            {MODES.map((mode) => (
              <li key={mode.label} className="flex items-center gap-2">
                <span aria-hidden className={mode.soon ? "size-1.5 rounded-full bg-line-control" : "size-1.5 rounded-full bg-brass"} />
                {mode.label}
                {mode.soon ? <span className="text-ink-faint">(soon)</span> : null}
              </li>
            ))}
          </ul>
        </div>
        <div className="w-full max-w-md xl:mx-auto xl:max-w-none">
          <AmbientBoard />
        </div>
      </section>

      <AuthModal
        key={authMode}
        isOpen={isAuthModalOpen}
        initialMode={authMode}
        onClose={() => setIsAuthModalOpen(false)}
        reason="Save your games and settings, and play online."
      />
    </main>
  );
}
