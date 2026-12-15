# SuperChess redesign review

Phase 5: the redesign checked against the Phase 1 audit (`DESIGN_AUDIT.md`). Date: 15 December 2026. Branch `redesign/ui-v2`.

## Scores

| | Before | After |
|---|---|---|
| Technical audit | **7 / 20**, Poor | **17 / 20**, Good |
| Design critique (Nielsen heuristics) | **15 / 40**, Poor | **30 / 40**, Good |
| Impeccable detector, source | 1 finding | 0 |
| Impeccable detector, live pages at 390 and 1440 wide | not run | 0 |
| Contrast | Several text, hint and highlight pairs failed | All 89 pairs pass, checked by script |

### Technical audit

| Dimension | Before | After | Why it isn't 4 |
|---|---|---|---|
| Accessibility | 1 | 4 | |
| Performance | 2 | 3 | The clock still re-renders the game page four times a second. The board skips those renders, but this wasn't profiled on a mid-range phone |
| Theming | 1 | 4 | |
| Responsive design | 1 | 3 | Real touch on a physical phone was not tested |
| Implementation integrity | 2 | 3 | 6 MB of old artwork in `public/images/about` is no longer used |

### Design critique

| Heuristic | Before | After | Still missing |
|---|---|---|---|
| Visibility of system status | 1 | 4 | |
| Match with the real world | 2 | 3 | Notation falls back to plain squares when a game didn't start from the normal position |
| User control and freedom | 1 | 3 | No cancel for a waiting room, no resign or draw. The server doesn't support them |
| Consistency and standards | 2 | 4 | |
| Error prevention | 2 | 3 | No premoves, by decision |
| Recognition over recall | 2 | 3 | Keyboard shortcuts (arrows, Enter, F, Q/N/R/B) are only hinted in labels |
| Flexibility and efficiency | 1 | 3 | |
| Aesthetic and minimalist design | 2 | 3 | The look stays close to chess.com, by your choice |
| Error recovery | 1 | 3 | |
| Help and documentation | 1 | 1 | Unchanged: modes and bot levels have one-line descriptions only |

⚠️ DEGRADED: single-context. As in Phase 1, both critique passes were done by one reviewer, not two isolated ones.

## Audit findings, one by one

**Fixed: 37 · Partly fixed: 4 · Open: 1 · Kept by decision: 1** (43 findings)

| ID | Was | Now | How it was checked |
|---|---|---|---|
| F1 · P0 | Phones lost the game panel | **Fixed.** Move strip, status, invite link, Copy and Share, and actions on one phone screen | Created a room at 375 wide |
| F2 · P0 | No keyboard play | **Fixed.** Arrows, Enter or Space, Escape, F to flip, Q/N/R/B to promote | Played e2–e4 by keyboard. Tab order checked |
| F3 | No check marker | **Fixed.** Red square with a light ring, status line and announcement | Bxf7+ and Qh4# |
| F4 | Waiting room dead end | **Partly fixed.** Link, Copy, Share, Lobby and the 15-minute note. No cancel, which needs a server endpoint | Created two rooms |
| F5 | Pieces teleported | **Fixed** | Measured: moves, captures, both castles, promotion, toppling king |
| F6 | Hints barely visible | **Fixed.** Dots at 3.3:1 or more on every board | Contrast script |
| F7 | Clock urged the wrong side | **Fixed.** Only the running clock changes colour; tenths under 10s | 25s and 8s positions |
| F8 | Nothing announced | **Fixed** | Read the live region after each move |
| F9 | Arial everywhere | **Fixed.** Besley and Hanken Grotesk | Computed fonts |
| F10 | Failed moves silent | **Fixed.** The piece returns and a message appears | Forced a 409 on a move |
| F11 | Raw server errors | **Fixed** | The forced error held a database stack trace; you'd see "Something went wrong. Try that again." |
| F12 | Game over dead end | **Fixed.** New game and Review moves in the panel, final position visible | Won and lost games |
| F13 | Unclear result wording | **Fixed.** "You won" or "You lost", then the reason | Same |
| F14 | Looks like chess.com | **Kept by decision.** You chose your original theme | |
| F15 | Hard-coded colours | **Fixed.** Tokens only; the browser theme colour is the one literal | Search |
| F16 | Settings had only Logout | **Fixed.** Theme, board, pieces, coordinates, hints, sound | Changed theme and board |
| F17 | No flip | **Fixed** | |
| F18 | Misleading off-turn dragging | **Fixed.** Only your own pieces drag, and only on your turn | |
| F19 | e2 -> e4 notation | **Fixed** | Unit tests and live games |
| F20 | Move list didn't scroll or review | **Fixed** | |
| F21 | Intro covered the board | **Fixed.** Removed; the player bars slide in instead | |
| F22 | Coordinates hard to read | **Partly fixed.** 4.65:1 or more, lower case, can be switched off. Still in the square corners | |
| F23 | Promotion picker | **Fixed.** Grows from the square; keys; closes when the game ends | Promoted to a knight with N |
| F24 | Invite code topped the panel | **Fixed** | |
| F25 | Reconnect lost moves | **Fixed** in `master` (merged), plus a "Reconnecting" note | |
| F26 | Lobby gaps | **Fixed** | Screenshot |
| F27 | Boxes inside boxes | **Fixed** | |
| F28 | Faint placeholders and edges | **Fixed** | Contrast script |
| F29 | Dialogs without focus handling | **Fixed.** Native dialogs | Focus in, Escape, focus back |
| F30 | Hover-only descriptions | **Fixed** | |
| F31 | Hover-only Play menu | **Fixed.** Removed | |
| F32 | "New Game" did two things | **Fixed.** Every button says what it does | |
| F33 | Hidden time controls | **Fixed.** All in view, as radio buttons | |
| F34 | Fake accuracy column | **Fixed** | |
| F35 | Dead buttons | **Fixed.** Removed; modes shown as coming soon | |
| F36 | Title typo, no h1 | **Fixed** | Titles checked |
| F37 | Phone sideways unplayable | **Fixed.** Squares 20px → 43px | Measured |
| F38 | Small tap targets | **Partly fixed.** 44px on touch screens everywhere except move hints, which use the whole square | |
| F39 | Phones scrolled past the board | **Fixed.** Setup first | |
| F40 | Re-render cost | **Partly fixed.** Board memoised, dragging touches the page directly. Not profiled on a phone | |
| F41 | 6 MB of artwork | **Open.** The files are no longer used but still in `public` | |
| F42 | Landing without a board | **Fixed** | |
| F43 | "Game not found" for every failure | **Fixed.** Separate messages with Try again and Lobby | |

## Before and after, screen by screen

| Screen | Before | After |
|---|---|---|
| **Landing** (signed out) | A headline beside icon cards. No board. Arial | A slowly replaying board (Légal's Mate) beside the headline. Clear "Playable today" and "Coming next" |
| **Home** (signed in) | Four cards whose descriptions showed only on hover, and a "Watch" panel for a feature that doesn't exist | A greeting, three clear actions with Quick match first, recent games, your record, and the slow board |
| **Game, desktop** | Board plus a side panel led by a 36-character code. Draw and Resign always disabled | Board as large as the screen allows, status line first, standard notation, review, flip, settings |
| **Game, phone** | No moves, no invite, no actions. Unplayable sideways | Everything on one screen upright. A full-height board sideways |
| **Moves on the board** | Instant jumps, faint dots, no check marker | Slides, fading captures, both pieces castling, a toppling king, clear hints, a red check square |
| **Setup** (online and bot) | Time control hidden in a dropdown. Dead Rated switch | Every time control in view. Bot colour and level. Modes marked as coming soon |
| **Lobby** | Stretched gaps, raw errors | Rooms with time control, Join and View, paste a link or code, an illustrated empty state |
| **History** | A fake accuracy column. "No games yet" after a bot game | Won, lost or draw badges, the reason, move count and colour. Says that bot games aren't saved |
| **About** | Dead Discord and feedback buttons, 6 MB of art | Plain facts, a board drawing, the Classic piece credit |
| **Dialogs and toasts** | No focus handling, raw stack traces | Native dialogs, sheets on phones, one toast at a time, plain messages |
| **Settings** | Only Logout | Theme, board, pieces, coordinates, hints, sound |

## How it was tested

- **Two-player game, end to end:** you were White in the browser; a second test player joined and moved through the API, on a throwaway database. It covered:
  - a live join
  - tap moves, captures both ways, and castling on both sides
  - a check given
  - Fool's Mate received
  - history and stats updating afterwards
- **Bot games:** keyboard moves, a drag, promotion by key, and checkmate.
- **Sizes:** 375×812, 768×1024, 812×375, 1024×768, 1280×720 and 1440×900. Nothing scrolls on the game screen.
- **Motion:** measured in the page, plus Impeccable motion captures with and without reduced motion.
- **Unit tests:** move tracking (7) and notation (5) added. 44 of 45 pass; the failure is the old test noted in the audit, whose expectation is wrong.

**Not tested:**
- a physical phone with real touch
- a real screen reader (labels and announcements were read from the page)
- performance on a mid-range phone
- two people on two devices

## Left for later

1. **Server features the interface is ready for:** resign, draw offers, cancelling a waiting room, premoves.
2. **The failing pawn test** in `utils/board/interactions.test.ts`: fix the test's expectation.
3. **Unused artwork:** remove the old About images (about 6 MB) if you don't need them.
4. **Help:** a short "How SuperChess works" for modes and bot levels, and a visible list of keyboard shortcuts.
5. **Profile the game page** on a mid-range phone and, if needed, move the clock tick out of the page.
6. **Coordinates** could move fully off the playing squares, to the board edge.
