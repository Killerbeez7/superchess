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
  ["Battlegrounds", "Arena rules that go beyond standard chess."],
  ["Special events", "Rules that change for a limited time."],
  ["New pieces", "Pieces that move in ways the old ones can’t."],
];

export default function AboutPage() {
  return (
    <main id="main" className="mx-auto w-full max-w-3xl px-4 py-10 lg:px-10 lg:py-16">
      <div className="sc-on-scene">
      <p className="sc-eyebrow">The game</p>
      <h1 className="mt-3 font-display text-hero font-semibold tracking-[-0.02em]">About SuperChess</h1>
      <p className="mt-5 text-lead text-ink-muted">
        SuperChess keeps everything that makes chess deep: the same board, the same pieces, the same clock. Then it
        starts bending the rules, so games turn on the decisions you make at the board rather than the lines you
        memorised before it.
      </p>
      </div>

      {/* eslint-disable-next-line @next/next/no-img-element -- a decorative painting with a fixed size */}
      <img
        src="/scenes/war-table-960.webp"
        srcSet="/scenes/war-table-960.webp 960w, /scenes/war-table-1920.webp 1672w"
        sizes="(min-width: 48rem) 42rem, 100vw"
        alt=""
        width={1672}
        height={941}
        loading="lazy"
        className="sc-stone mt-10 aspect-[16/8] w-full rounded-panel object-cover"
      />

      <section aria-labelledby="now-title" className="sc-stone mt-10 rounded-panel p-6 lg:p-8">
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

      <section aria-labelledby="next-title" className="sc-stone mt-4 rounded-panel p-6 lg:p-8">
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

      <div className="mt-10 flex flex-wrap gap-3">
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
