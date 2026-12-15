import type { Metadata } from "next";

import { ButtonLink } from "@/components/ui/Button";
import { ONLINE_SETUP_HREF } from "@/features/game/setupRoutes";

export const metadata: Metadata = { title: "About" };

const NOW = [
  ["Online games", "Quick match, private rooms you share with a link, and an open lobby."],
  ["Server-checked moves", "Every move is checked and saved on the server, so both players always see the same game."],
  ["A practice bot", "Three levels, either colour, any time control."],
  ["Your record", "Finished online games and your win, draw and loss totals."],
];

const NEXT = [
  ["Battlegrounds", "Arena rules for when standard chess stops being enough."],
  ["Special events", "Rules that change for a limited time."],
  ["New pieces", "Pieces that move in ways the old ones can’t."],
];

export default function AboutPage() {
  return (
    <main id="main" className="mx-auto w-full max-w-3xl px-4 py-10 lg:px-10 lg:py-16">
      <h1 className="font-display text-hero font-semibold tracking-[-0.02em]">About SuperChess</h1>
      <p className="mt-5 text-lead text-ink-muted">
        SuperChess keeps everything that makes chess deep: the same board, the same pieces, the same clock. Then it
        starts bending the rules, so games turn on the decisions you make at the board rather than the lines you
        memorised before it.
      </p>

      <div
        aria-hidden
        className="mt-10 aspect-[3/1] w-full bg-raised-hover"
        style={{
          maskImage: "url(/art/backdrop.svg)",
          WebkitMaskImage: "url(/art/backdrop.svg)",
          maskSize: "cover",
          WebkitMaskSize: "cover",
          maskPosition: "bottom",
          WebkitMaskPosition: "bottom",
        }}
      />

      <section aria-labelledby="now-title" className="mt-12">
        <h2 id="now-title" className="font-display text-heading font-semibold">
          Playable today
        </h2>
        <dl className="mt-5 grid gap-5 sm:grid-cols-2">
          {NOW.map(([title, text]) => (
            <div key={title}>
              <dt className="font-semibold">{title}</dt>
              <dd className="mt-0.5 text-ink-muted">{text}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section aria-labelledby="next-title" className="mt-12">
        <h2 id="next-title" className="font-display text-heading font-semibold">
          Coming next
        </h2>
        <dl className="mt-5 grid gap-5 sm:grid-cols-2">
          {NEXT.map(([title, text]) => (
            <div key={title}>
              <dt className="font-semibold">{title}</dt>
              <dd className="mt-0.5 text-ink-muted">{text}</dd>
            </div>
          ))}
        </dl>
      </section>

      <div className="mt-12 flex flex-wrap gap-3 border-t border-line pt-8">
        <ButtonLink href={ONLINE_SETUP_HREF} variant="primary">
          Play a game
        </ButtonLink>
        <ButtonLink href="/games" variant="secondary">
          Your games
        </ButtonLink>
      </div>

      <p className="mt-12 text-small text-ink-muted">
        The Classic piece set is by Uray M. János, based on pieces from Wikimedia Commons, under the Creative Commons
        Attribution-ShareAlike licence.
      </p>
    </main>
  );
}
