# SuperChess design system

Tokens live in `frontend/superchess-web/src/app/tokens.css`, board styles in `board.css`, shared layout and motion classes in `globals.css`. Every screen uses the system as of Phase 4.

Live preview, private to the owner: https://claude.ai/artifact/KVb3aRzHHRF29trCjqSonL

## Direction

**A battleground.** The app sits in the world of the original SuperChess paintings: dark stone under a gold sky, with embers in the air. Panels are stone. Gold marks what is live or chosen (your turn, the running clock, a selected option). Green marks the one thing to do next. Glow is allowed, but only on those live things, never as decoration.

### Scenes

A painted scene sits behind every page (`Scene.tsx`, `scene.css`), chosen by area:

| Area | Scene | Treatment |
|---|---|---|
| Home, landing, About | Battlefield | Bright at the top, fading into stone, with slow embers |
| Play, lobby | War table | Darkened |
| Your games | War room | Darkened |
| A game | Battlefield | Out of focus and shaded, so the board leads |

- Text placed straight on a scene uses `.sc-on-scene`; anything longer sits on a `.sc-stone` panel.
- The light theme has no scene.
- Reduced motion removes the embers.
- Scenes are built from `design/art-source` with `node scripts/build-scenes.mjs` (about 290 KB in all).

Three bolder directions were drawn and shown first:

| Direction | Idea | Outcome |
|---|---|---|
| Shape shows movement | Bauhaus chess set, yellow and slate | Not chosen |
| Rotated pieces | Chess problem magazines, pink and hatched squares | Not chosen |
| The bulging board | Op-art grids, cobalt and orange | Not chosen |

The owner's decision, 13 December 2026: the original colours and theme were good. Give them a slight colour touch, nothing shiny, and put the work into typography, spacing, structure and animation.

The audit noted that the old palette sits close to chess.com (F14). Keeping it is a deliberate choice. The app sets itself apart through its lettering, its brass state colour, its status headline, its pieces and its motion.

### Rules that keep it recognisable

1. **Green is for things you can do.** Buttons, selected options, links. Never decoration.
2. **Brass is for where the game is.** Running clock, current move, last move, selected square.
3. **Red is for danger only.** Check, the final ten seconds, destructive actions.
4. **The status headline speaks first.** "Your move", "Check", "Checkmate. You won." It is the largest text on the game screen.
5. **Nothing covers the board while a clock runs**, except the promotion picker on its own square.

## Colour

OKLCH, with dark as the default theme. People mostly play in the evening on a phone or laptop, and the original was dark.

### What "a slight touch" means

| Role | Original | Now (dark) | Change |
|---|---|---|---|
| Page | `0.303 0.007 68` | `0.296 0.009 68` | Barely darker, slightly warmer |
| Panels | `0.261 0.006 78` | `0.252 0.008 74` | A clearer step from the page |
| Green | `0.716 0.148 131` | `0.69 0.122 132` | Less saturated, so less shiny |
| Light squares | `0.833 0.051 84` | `0.845 0.045 82` | Slightly cleaner |
| Dark squares | `0.506 0.059 70` | `0.53 0.06 64` | Slightly lighter, so dark pieces show up better |
| Brass | none | `0.79 0.085 82` | New. Replaces the bright yellow highlights |

The old neutral greys without any warmth are gone. Every grey now leans towards the wood.

### Roles

| Utility | Use |
|---|---|
| `bg-canvas` | Page |
| `bg-surface` | Navigation, panels, dialogs |
| `bg-well` | Text fields, tab tracks: things set into a panel |
| `bg-raised`, `bg-raised-hover` | Secondary buttons, selected navigation, toasts |
| `text-ink`, `text-ink-muted`, `text-ink-faint` | Main text, supporting text, move numbers and hints |
| `border-line`, `border-line-control` | Separators, and edges of fields and options |
| `bg-green`, `-hover`, `-press`, `text-on-green` | Primary action |
| `text-green-ink`, `bg-green-soft` | Green text, quiet success areas |
| `bg-brass`, `bg-brass-soft`, `text-on-brass` | Running clock, current move |
| `bg-warning`, `text-on-warning` | Running clock under 30 seconds |
| `bg-danger`, `text-danger-ink`, `bg-danger-soft`, `text-on-danger` | Final 10 seconds, check, errors |

### Boards

`data-board` picks **walnut** (default), **slate** or **moss**. It works with either theme.

Each state uses shape as well as colour, so it survives colour blindness:

| State | Look |
|---|---|
| Selected | Solid brass square |
| Last move | Muted gold tint on both squares |
| Can move here | Dot, 30% of the square |
| Can capture here | Ring around the piece, 92% of the square |
| Check | Red square with a light inner ring. Red alone disappears on dark squares |
| Drag target | Light inner ring |
| Keyboard cursor | Double ring, light inside dark |

### Contrast

`node scripts/check-token-contrast.mjs`, run from `frontend/superchess-web`, checks text, control and board pairs in both themes and all three boards. All pass. Lowest results:

| Group | Needs | Lowest |
|---|---|---|
| Text, dark | 4.5 | 4.80 |
| Text, light | 4.5 | 4.74 |
| Field edges and focus | 3 | 3.04 |
| Board coordinates | 4.5 | 4.65 |
| Move hints | 3 | 3.32 (was 1.48) |

## Type

- **Besley** for headings, the status line, results and the logo. It is a sturdy Clarendon, the kind of lettering cut in wood for posters and club signs, so it belongs with a walnut board.
- **Hanken Grotesk** for everything else. It stays clear at small sizes, and its fixed-width figures stop clocks and move numbers from jittering.

Both are free and will load through `next/font` in Phase 4, replacing Geist. The monospace face goes away.

| Utility | Size / line | Face | Use |
|---|---|---|---|
| `text-hero` | 40 to 64 / 1.06 | Besley 600 | Landing headline only |
| `text-display` | 36 / 42 | Besley 600 | Page titles |
| `text-heading` | 28 / 34 | Besley 600 | Status line, section titles |
| `text-title` | 22 / 28 | Besley 600 | Card and dialog titles, phone status line |
| `text-clock` | 28 / 32 | Hanken 600, tabular | Clocks |
| `text-lead` | 18 / 28 | Hanken 400 or 600 | Introductions, player names |
| `text-body` | 16 / 24 | Hanken 400 to 600 | Default, buttons, moves |
| `text-small` | 14 / 20 | Hanken 400 | Supporting lines, field labels |
| `text-caption` | 13 / 18 | Hanken 600 | Coordinates, badges. Nothing smaller, except coordinates on phones |

Labels are in sentence case. The 35 all-caps labels go. Text columns stop at 62 characters.

## Spacing and structure

Built on 4px steps with Tailwind's normal numbers. Use only **4, 8, 12, 16, 24, 32, 48, 80**.

| Relationship | Gap |
|---|---|
| Icon and its label, title and its line | 4 to 12 |
| Items in one group | 8 |
| Inside a panel | 24 wide screens, 16 phones |
| Board to panel | 24 wide, 16 medium, 8 phone |
| Between groups in a panel | 24 to 32 |
| Between page sections | 80 wide, 48 phone |

Controls are 44px tall or more. Panels are never nested inside panels; use a separator line or space.

### Game screen

| Screen | Layout |
|---|---|
| 1024 and wider | Side navigation 224, board as tall as the screen allows, panel 272 to 380 |
| 640 and wider, held sideways | Top bar, board, panel beside it |
| Phones and tablets, upright | Top bar, opponent, board, you, then the panel: move strip, status, actions |
| Phones held sideways | Narrow navigation rail, board at full height, players and status beside it |

The layout lives in `.game-layout` in `globals.css`. The `wide` and `phone-land` Tailwind variants use the same breakpoints. Setup and lobby screens use the same layout with a preview board, and show only the panel on upright phones.

Panel order is always status, moves, actions. A waiting room shows the invite link where moves will go. A finished game shows the result and "New game" in the status area, so the final position stays visible.

**Corners:** board 4, controls 8, panels 12, dialogs 16. **Shadows:** only for things that float, so popovers, toasts and dialogs. **Layers:** hint 1, piece 2, dragged piece 10, navigation 30, popover 40, dialog 50, toast 60.

## Motion

Decided with emil-design-eng's questions, in order: how often is it seen, what is it for, which curve, how fast.

| Token | Value | Used for | Why this value |
|---|---|---|---|
| `--sc-press` | 120ms | Button press, to 97% size | Short enough to feel physical |
| `--sc-hover` | 150ms, `ease` | Hover colour | Colour changes want a gentle curve |
| `--sc-piece` | 180ms, ease-out | Piece slides, castling, flip back | Seen dozens of times a game, so it stays under 200ms. Ease-out covers most of the distance in the first 60ms. The usual ease-in-out for moving objects starts slowly, which reads as lag on a clock |
| `--sc-capture` | 140ms | Captured piece fades to 82% size | Finishes before the capturing piece lands |
| `--sc-hint`, `--sc-hint-step` | 110ms, 10ms apart | Move hints, nearest first | Shows direction. The normal 30 to 80ms gap would make a queen's 27 hints take over a second, so total delay is also capped at 80ms |
| `--sc-check`, `--sc-check-delay` | 420ms after 120ms | Check mark settles on the king | Starts as the piece lands, so cause comes before effect. It plays once and never loops |
| `--sc-enter`, `--sc-exit` | 200ms, 140ms | Status line, new move, popovers | Leaving is faster than arriving |
| `--sc-dialog` | 240ms in, 140ms out | Dialogs, from 96% size | Seen rarely, so it can be calmer |
| `--sc-toast` | 400ms, `ease` | Toasts, from the bottom edge | Sonner's timing. Soft, because it interrupts |
| `--sc-result` | 600ms | Checkmate: the beaten king topples, after the final move lands | Happens once a game, so this is where some drama is allowed |
| Page enter | 200ms, 4px | Each route fades in | Seen on every navigation, so it is short and barely moves |
| Home board | 900ms, `ease-move`, a move every 2.4s | Replays Légal’s Mate | Decoration, so it is slow. It pauses off screen and in background tabs, and holds still under reduced motion |
| `--sc-shift` | 8px | How far entering text travels | Enough to notice, too little to distract |

**Curves:** `ease-enter` `cubic-bezier(0.23, 1, 0.32, 1)` is the default. `ease-move` `cubic-bezier(0.77, 0, 0.175, 1)` is for the home screen's slow board. `ease-drawer` `cubic-bezier(0.32, 0.72, 0, 1)` is for side panels.

**Springs:** `--sc-spring-return` (duration 0.3, bounce 0.15) sends a wrongly dropped piece home with a touch of weight. `--sc-spring-sheet` (duration 0.36, bounce 0) is for phone sheets, which should settle without wobble. Both are plain CSS `linear()` curves.

### Rules

- **Nothing waits for an animation.** Moves apply at once and the picture catches up. A new move retargets the piece from wherever it is.
- **A piece you dragged does not slide.** It is already there.
- **Moves made by keyboard are instant.** The opponent's replies still slide.
- **Only `transform` and `opacity` move things.** Colour may fade.
- **Hover effects need a real pointer**, so they don't stick after a tap.
- **Reduced motion:** nothing travels, shrinks or pulses. Short fades remain so changes are still noticed.
- **No animation library.** CSS transitions and the browser's Web Animations API cover all of this. A dependency would add weight without adding anything.

## Components

Every control has default, hover, pressed, focused, disabled and busy states. Focus is a 2px `focus` outline with a 2px gap.

| Component | Specification |
|---|---|
| **Button** | 44px, 18px side padding, 8px corners, weight 600. Primary is green, secondary `raised`, quiet is text only, destructive red. One primary per screen. Busy keeps its width and changes its words ("Starting") |
| **Card** | `surface`, 12px corners, 24px padding, no border or shadow. If clickable, the whole card is one button with a visible description |
| **Dialog** | Native `<dialog>`. 420px wide, 28px padding, 16px corners. Focus moves in and returns, Escape closes, and the safe choice is focused first. Only for decisions that must interrupt. On phones, settings open as a sheet |
| **Toast** | `raised`, bottom centre, one at a time, 2.6 seconds. Errors stay until dismissed and offer a next step. Placed clear of the board during play |
| **Tabs** | `well` track with a `raised` thumb that slides by `transform`. Arrow keys move between tabs |
| **Field** | 48px, `well`, 1px control border, label above at 14px, message below. Never only a placeholder |
| **Option group** | Time control, colour, bot level. Radio group, 48px options in three columns, selected one solid green |
| **Move list** | Three columns: number 40px, White, Black. 36px rows, standard notation. Current move has a `brass-soft` pill. Scrolls to the newest. A sideways strip on phones |
| **Player bar** | 48px. Colour chip 12 by 32, name at 18px weight 600, one supporting line, clock on the right. Names shorten before the clock does |
| **Clock** | 28px tabular, at least 96px wide. Waiting is plain, running is brass, under 30 seconds orange, under 10 red with tenths. Only the running clock changes colour. Screen readers hear it at 30 and 10 seconds, not every second |
| **Promotion picker** | Four pieces in a column growing from the promotion square. Q, R, B, N and arrow keys. Escape cancels. Closes if the game ends |
| **Status line** | Besley heading plus one line of explanation. Announced to screen readers |
| **Settings** | Sheet on phones, dialog elsewhere. Theme (dark, light, match device), board, pieces, coordinates, move hints, sound. Saved on the device and applied before the first paint |
| **Eval bar** | 12px wide beside the board, ink for Black and cream for White, moving by `transform: scaleY` over 400ms. **Specified but not built:** the app has no engine evaluation to show |
| **Empty state** | One drawing, one sentence, one action |

## Artwork

Every drawing comes from one script, `frontend/superchess-web/scripts/build-art.mjs`, so a changed shape updates the pieces, illustrations and icons together. Run `node scripts/build-art.mjs` after an edit.

| Asset | Where | Notes |
|---|---|---|
| **Club pieces** (default) | `public/pieces/club/` | Slab feet and turned collars that echo Besley's letters. White has a dark outline. Black has a thin ivory rim, so it stays readable on dark squares. 12 files, 0.7 to 1.8 KB each. Checked at 24, 32, 48, 64 and 96px on all three boards |
| **Classic pieces** | `public/pieces/classic/` | The original set, by Uray M. János, CC BY-SA. The credit is shown beside the option and must stay |
| **Logo** | `public/brand/crest.svg` | The crest: a gold knight on a stone shield. Beside it, SUPERCHESS in spaced gold capitals (Besley) |
| **App icons** | `src/app/icon.svg`, `apple-icon.png`, `favicon.ico` | The crest; on dark stone for Apple. Built by `scripts/build-brand.mjs` |
| **Board textures** | `public/boards/` | Walnut grain, slate, brushed moss. Transparent overlays through `--sc-board-texture`, drawn at `background-size: 50%` |
| **Empty states** | `public/art/` | `no-games`, `no-rooms`, `not-found`, `offline`. Work on both themes |
| **Backdrop** | `public/art/backdrop.svg` | A board receding into the distance. Use it as a CSS mask, so it takes a theme colour |

Pieces need a board-coloured background. On near-black, the white queen's crown points disappear, so the promotion picker and any piece preview sit on `--sc-board-light` or `--sc-board-dark`.

## How to use it

- Use the utilities above. Don't write raw colours, sizes or durations in components.
- `data-theme="light"` on `<html>` switches theme. `data-board="slate"` switches board.
- Text is Hanken Grotesk by default. Headings use `font-display`.
