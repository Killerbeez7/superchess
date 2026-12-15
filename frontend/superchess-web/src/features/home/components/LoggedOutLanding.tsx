"use client";

import { useCallback, useState } from "react";

import { Button, ButtonLink } from "@/components/ui/Button";
import { AuthModal } from "@/features/auth/components/AuthModal";
import type { AuthMode } from "@/features/auth/components/AuthModal";
import { AmbientBoard } from "@/features/home/components/AmbientBoard";

const TODAY = [
  ["Online games", "Quick match, private rooms with a link, and an open lobby."],
  ["A bot to practise on", "Three levels, either colour, any time control."],
  ["Your record", "Finished online games and your results, saved to your account."],
];

const NEXT = [
  ["Battlegrounds", "Arena rules that go beyond standard chess."],
  ["Special events", "Rules that change for a limited time."],
];

export function LoggedOutLanding() {
  const [authMode, setAuthMode] = useState<AuthMode>("register");
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);

  const openAuth = useCallback((mode: AuthMode) => {
    setAuthMode(mode);
    setIsAuthModalOpen(true);
  }, []);

  return (
    <main id="main" className="mx-auto w-full max-w-6xl px-4 py-10 lg:px-10 lg:py-16">
      <section className="grid items-center gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,28rem)] lg:gap-16">
        <div className="sc-on-scene">
          <p className="sc-eyebrow">Online chess, played as a battle</p>
          <h1 className="mt-3 font-display text-hero font-semibold tracking-[-0.02em] [text-wrap:balance]">
            Chess that starts familiar, then refuses to stay predictable.
          </h1>
          <p className="mt-5 max-w-[52ch] text-lead text-ink-muted">
            Play real people or a bot in timed games today. New rules and modes are on the way, built for players
            who would rather think than recite opening lines.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Button variant="primary" onClick={() => openAuth("register")}>
              Create a free account
            </Button>
            <Button variant="secondary" onClick={() => openAuth("login")}>
              Sign in
            </Button>
          </div>
        </div>
        <div className="mx-auto w-full max-w-md lg:max-w-none">
          <AmbientBoard />
        </div>
      </section>

      <section className="sc-stone mt-20 grid gap-12 rounded-panel p-6 md:grid-cols-2 lg:p-10" aria-label="What you can do">
        <div>
          <h2 className="font-display text-title font-semibold">Playable today</h2>
          <dl className="mt-4 grid gap-4">
            {TODAY.map(([title, text]) => (
              <div key={title}>
                <dt className="font-semibold">{title}</dt>
                <dd className="text-ink-muted">{text}</dd>
              </div>
            ))}
          </dl>
        </div>
        <div>
          <h2 className="font-display text-title font-semibold">Coming next</h2>
          <dl className="mt-4 grid gap-4">
            {NEXT.map(([title, text]) => (
              <div key={title}>
                <dt className="font-semibold">{title}</dt>
                <dd className="text-ink-muted">{text}</dd>
              </div>
            ))}
          </dl>
          <ButtonLink href="/about" variant="quiet" className="-ml-4 mt-4">
            More about SuperChess
          </ButtonLink>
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
