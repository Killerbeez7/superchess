# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Players who already know chess and are tired of opening theory. They want a game that can turn, without hours of memorised preparation first. They arrive to play now: against a stranger, a friend with a link, or a bot. (Confirmed by the owner, December 2026.)

They know how pieces move and what a clock is. They do not need chess explained, but SuperChess-specific ideas (modes, variants) do need explaining.

## Product Purpose

Real-time online chess with server-validated moves, plus a bot to practise against. Standard chess works today. The intent is to grow into modes with new rules, pieces and boards. Success is someone starting a game quickly, following it without friction, and wanting another.

## Positioning

Chess that starts familiar, then refuses to stay predictable. Standard rules now, with rule-bending modes as the reason to come back.

## Operating Context

- Games are timed, from 1 minute to 30 minutes. In short games every second of interface delay costs the player.
- Played on desktop and phone browsers.
- An online game starts through quick match, an invite link, or the open-games lobby.
- Both players see the same server state. The server decides legality, results and clocks.

## Capabilities and Constraints

Works today:
- Email accounts; playing requires signing in
- Quick match, invite rooms, open-games lobby, bot games at three levels, choice of colour against the bot
- Time controls: 1+0, 1+1, 2+1, 3+0, 3+2, 5+0, 10+0, 15+10, 30+0
- Checkmate, stalemate and timeout endings
- Match history and win/draw/loss totals for online games only (bot games are excluded by the server)
- Move, capture, castle, check, promotion and game-end sounds

Not supported by the backend, so the interface must not offer them as working: resign, draw offers, rematch, premoves, cancelling a waiting room, rated games, training, stats pages, rankings, spectating, accuracy analysis.

Constraints:
- Redesign work is presentation only. Game rules, move validation, bot and multiplayer code stay unchanged.
- Stack: Next.js 16, React 19, TypeScript, Tailwind CSS 4, SignalR, Howler.
- The moves API returns from-square, to-square and colour. It does not return the promotion piece.

Decisions:
- Hide controls that do nothing.
- Keep Battlegrounds and Special Event visible in game setup as teasers, clearly marked as not available yet.

## Brand Commitments

The name SuperChess.

The original look: warm charcoal, green and a walnut board, matte rather than shiny. The owner chose to keep it, with only a slight colour adjustment, after seeing three bolder alternatives (December 2026). Type, spacing, structure, motion, logo, pieces and artwork are open.

## Evidence on Hand

- Real screenshots in `docs/images/`
- Fantasy chess artwork in `frontend/superchess-web/public/images/about/`
- Current piece set in `frontend/superchess-web/public/pieces/`, by Uray M. János, based on a Wikimedia Commons set, under a Creative Commons attribution share-alike licence. It needs a visible credit if it stays selectable.
- No testimonials, player counts, ratings data or press. Do not invent any.

## Product Principles

1. The board comes first. Nothing covers it or competes with it while a clock is running.
2. Never make the player guess whose turn it is, what just happened, or whether a move went through.
3. Speed is respect. The interface never costs the player clock time.
4. Only offer what works. Teasers say plainly that they are teasers.
5. The phone is a full place to play, not a reduced one.

## Accessibility & Inclusion

Target WCAG 2.2 AA. A full game must be playable by keyboard, with moves announced to screen readers, and with a non-animated fallback for reduced motion.
