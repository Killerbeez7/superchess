# SuperChess design audit

Phase 1 of the redesign. No app code was changed. Date: 13 December 2026. Baseline commit: `a125ff8`.

Severity: **P0** blocks a task, **P1** causes real difficulty or fails WCAG AA, **P2** is an annoyance with a workaround, **P3** is polish.
File paths are relative to `frontend/superchess-web/src/` unless they start with another folder.

## Verdict

The game underneath is solid: moves feel instant, legality is reliable, and the server stays in charge. The interface on top of it fails in three places.

1. **The board doesn't tell you what is happening.** Check has no indicator, pieces jump between squares, and move hints are close to invisible.
2. **The phone version is missing half the product.** There is no move list, no invite link, and nothing to do after a game ends.
3. **It looks like chess.com.** The same charcoal, the same green (`#81b64c`), the same layout, set in Arial. Nothing on screen says "chess that refuses to stay predictable".

| Score | Result | Band |
|---|---|---|
| Technical audit | **7 / 20** | Poor |
| Design critique (Nielsen heuristics) | **15 / 40** | Poor |

## How this was tested

- The app was run locally with the real backend and a disposable database, not your `superchess_db`.
- Screens checked: landing, home, lobby, online setup, bot setup, game room, history, about, sign-in dialog, settings. Widths: 1440×900, 768×1024, 375×812, and 812×375.
- Played with click-to-move and mouse drag. Check, promotion, low time, timeout, checkmate and stalemate were reached by loading prepared positions.
- Contrast was calculated from the colour values in the code. Impeccable's detector was run over `src`; it returned one finding (F9).

**Not tested:** a physical phone, real touch input, a screen reader, two live human players, and a dropped connection (F25 comes from reading the code).

⚠️ DEGRADED: single-context. Impeccable's critique is meant to use two isolated reviewers. I did both passes myself, because this session only starts extra agents when you ask for them. The design review was not kept blind to the detector.

## Top 10 problems

| # | Problem | Proposed fix | Findings |
|---|---|---|---|
| 1 | **Phones lose the whole game panel.** Below 1024px there is no move list, no invite code or link, and no new-game button. "Play Friend" ends on a waiting screen with nothing to share. | Design the phone layout as its own screen: board, player bars, a one-line move strip, and an action bar that opens a sheet. Show the invite link and a share button on the waiting screen. | F1, F4 |
| 2 | **Nothing on the board shows check.** Only a sound marks it. | Red king square with a short pulse, "Check" in the turn status, and a screen-reader announcement. | F3 |
| 3 | **Keyboard and screen-reader users cannot play.** Squares are plain `div`s, and nothing is announced. | Make the board a proper grid: arrow keys move a cursor, Enter selects and moves, Escape cancels. Announce each move. | F2, F8 |
| 4 | **Pieces teleport.** No board element animates at any point in a move, so opponent moves are easy to miss, above all captures and castling. | Slide pieces with `transform` in about 180ms, fade captured pieces, move both pieces when castling. Every move interruptible. | F5 |
| 5 | **Move hints are nearly invisible.** Dots measure 1.48:1 and 1.76:1 against their squares and stay 12px wide on a 91px square. The selected square differs from the last move by 1.03:1. | Size hints relative to the square, aim for 3:1, and give selected, last move, check and capture different shapes as well as colours. | F6 |
| 6 | **The clock can point at the wrong player.** Under 30 seconds an idle clock turns orange and outshouts the active one. The colours are the only turn indicator. | Show whose turn it is separately from urgency. Only the running clock goes urgent. Add tenths under 10 seconds. | F7 |
| 7 | **Failed moves say nothing.** The game screen never shows its own error message. A rejected move slides back silently. Elsewhere, raw server text reaches the player. | One message pattern that says what failed and what to do next. Never print raw server text. | F10, F11 |
| 8 | **Game over is a dead end.** The dialog covers the final position and offers only "Review board". On a phone there is nothing after that. | Put the result beside or below the board, worded for the player who won or lost, with "New game" first and "Review" second. | F12, F13 |
| 9 | **There is no identity and no system.** Chess.com's palette, Arial, 13 files with hard-coded colours, seven corner-radius steps, 35 all-caps labels. | Phase 2: a new direction and one set of tokens for colour, type, spacing, radius and motion. | F9, F14, F15 |
| 10 | **Settings contains only "Logout".** No sound control, theme, board, pieces, coordinates or flip. | A real settings panel, reachable during a game, with changes applied immediately. | F16, F17 |

## Findings

### Board and game screen

| ID | P | Where | What is wrong | Fix |
|---|---|---|---|---|
| F1 | P0 | `features/game/components/room/GameRoomShell.tsx:21` | The side panel is `hidden lg:block`, with no replacement. On a 375px phone the game screen has zero controls of its own. The invite code exists only in that panel, so a phone user must copy the address bar to invite anyone. | Phone-specific layout with move strip, action sheet and share button. |
| F2 | P0 | `features/game/components/board/ChessBoard.tsx:100` | Squares have no role, no `tabindex` and no key handling. 0 of 64 can take focus. Fails WCAG 2.1.1 Keyboard (level A). | Grid pattern with a roving cursor. Keep pointer handling as it is. |
| F3 | P1 | `ChessBoard.tsx` | No check state. `isKingInCheck` already exists, but on this screen it only chooses a sound. | Pass the checked king's square to the board and mark it. |
| F4 | P1 | `features/game/components/GameSearchingOverlay.tsx` | "Waiting for opponent" has no share, no cancel and no elapsed time. The server has no cancel endpoint. | Share invite, plus "Back to lobby" with a note that the room stays listed for 15 minutes. |
| F5 | P1 | `ChessBoard.tsx` | Sampled through a full move and reply: 0 running animations on the board. | See Motion. |
| F6 | P1 | `ChessBoard.tsx:133`, `:137`, `app/globals.css` | Hint contrast is 1.48:1 on dark and 1.76:1 on light squares. Last move on light squares is 1.08:1. Selected against last move is 1.03:1. The capture ring is 2px at 25% black. | New state colours checked on every board theme. Use shape as well as colour. |
| F7 | P1 | `GamePlayerBar.tsx:23` | `getTimerStateClass` checks remaining time before checking whose turn it is, so an idle clock under 30s turns orange. White on that orange is 3.19:1; that passes only as large text. | Turn and urgency as two separate signals. |
| F8 | P1 | Game screen | No live region. Moves, check, turn changes and results are never announced. Fails WCAG 4.1.3 Status Messages. | Polite region for moves, assertive for check and result. |
| F10 | P1 | `app/game/[id]/page.tsx:195` | The page takes `setError` from `useGame` but never reads `error`. Network failures, conflicts and join errors disappear. Confirmed: a server 409 returned the king to its square with no message. | Show it as a toast near the board. |
| F12 | P1 | `GameEndBanner.tsx:67` | The only action is "Review board". No new game. The box sits over the final position, hiding the mate. | Result panel outside the board area. |
| F13 | P2 | `GameEndBanner.tsx` | "Checkmate" is 12px and the sentence below is 18px. The loser reads only "X wins." | Lead with "You won" or "You lost", then the reason. |
| F17 | P2 | `ChessBoard.tsx` | No board flip. Orientation follows the player's colour only. | Flip button and an `F` key. |
| F18 | P2 | `features/game/hooks/useBoardSelection.ts:43` | Off-turn, your own pieces still show legal dots and can be dragged, then snap back with no reason. It looks like premove but is not. | Show off-turn selection in a neutral style with no drop targets. |
| F19 | P2 | `MoveHistoryRow.tsx:12` | Moves read `e2 -> e4` and castling reads `e1 -> g1`. This audience reads standard notation. | Work out standard notation for display. See Open questions for promotions. |
| F20 | P2 | `GameRightSidebar.tsx:170` | The move list never scrolls to the newest move and rows cannot be clicked. | Auto-scroll and mark the current move. Stepping back through moves can be added as display only. |
| F21 | P2 | `GameStartOverlay.tsx`, `globals.css:160` | The intro covers the board almost fully for about 0.9 of its 1.5 seconds while White's clock is already running. | Keep the board visible. Animate the player bars instead. |
| F22 | P2 | `ChessBoard.tsx:121`, `:127` | Coordinates are 9px on phones, sit underneath the pieces, and reach 1.89:1 on dark squares. | Lower-case files, placed clear of the pieces, at 4.5:1, with an off switch. |
| F23 | P1 | `PromotionPicker.tsx:34` | Opens mid-screen, far from the pawn, and covers the board. Escape does nothing and focus stays on the page. If time runs out while it is open, the "Time expired" dialog opens underneath it and the picker stays on top. | Small picker at the promotion square, with arrow and letter keys. Close it when the game ends. |
| F24 | P2 | `GameRightSidebar.tsx` | The top of the panel goes to a 36-character invite code, even in bot games where there is nobody to invite. The code is repeated under Info. | Moves first. Show the invite only while a room is waiting. |
| F25 | P1 | `lib/realtime/gameHub.ts:8`, `useGameRealtime.ts:76` | From code: "Connected" is set once and never updated when the connection drops. After an automatic reconnect the room is not rejoined, so opponent moves would stop arriving. | Multiplayer code, outside this job. See Found along the way. |

### Colour, type and layout

| ID | P | Where | What is wrong | Fix |
|---|---|---|---|---|
| F9 | P1 | `app/globals.css:107` | `body` is set to Arial, which overrides the Geist Sans that the layout loads. All headings and text render in Arial. Geist Mono does work in clocks and the move list. | Replace as part of the new type system. |
| F14 | P1 | Whole app | The palette, green accent, left navigation and board-plus-panel layout match chess.com closely. | New direction in Phase 2. |
| F15 | P2 | Whole app | 13 files contain hard-coded colours, 21 uses of `#b8b8b8` alone. The variables duplicate each other (`--accent` and `--primary-green`). Corners run from `sm` to `3xl`. 35 all-caps labels use five letter-spacings. | One token set, no raw colours in components. |
| F26 | P2 | `LobbyPanel.tsx:68` | On desktop the lobby's rows stretch to fill the height, leaving gaps of about 100px between "New Game", "Join by code" and "Open games". | Let rows size to their content. |
| F27 | P2 | Most screens | Cards inside cards inside cards. Panels separate from the page at only 1.15:1, so borders do all the work. | Fewer containers, clearer surface steps. |
| F28 | P2 | Input fields | Placeholder text is 3.04:1 to 3.46:1, below 4.5:1. Input borders are 1.28:1. Selected-option subtitles on green are 4.31:1. | Fix in tokens. |

Passing contrast: main text 14.19:1, muted text 7.80:1, dark text on green 6.93:1, critical clock 6.47:1.

### Screens outside the game

| ID | P | Where | What is wrong | Fix |
|---|---|---|---|---|
| F11 | P1 | `features/auth/api/auth.ts` (`parseApiError`) | Any non-JSON response is printed as is. During testing a full server stack trace filled the sign-up dialog and broke its layout. Production would show shorter but still raw text. The API client's own network message tells players to run `npm run run:backend`. | Map errors to plain messages by type. |
| F16 | P1 | `components/app-shell/SettingsButton.tsx` | Settings contains only "Logout", or a sentence telling guests to sign in. Sound cannot be turned off. | Full settings panel, available to guests. |
| F29 | P1 | `AuthModal.tsx:41`, `AccountButton.tsx:28`, `PromotionPicker.tsx`, `GameEndBanner.tsx` | No dialog moves focus in, traps it, or closes on Escape. Three of the four have no dialog role. | One shared dialog built on the native `<dialog>` element. |
| F30 | P2 | `HomeActionCard.tsx:52` | Card descriptions appear only on hover. Touch and keyboard users never see them. | Always show them. |
| F31 | P2 | `AppSidebarPlayItem.tsx`, `globals.css:214` | The Play menu opens on mouse hover only. Its 3 links can still take focus while invisible. | Open on focus and click too, or remove it. |
| F32 | P2 | Home, `/play`, `/play/online/new` | "New Game" opens setup from Home but immediately creates a room from the lobby. Three play screens overlap. | One setup screen. Name each button for what it does. |
| F33 | P2 | `GameSetupDropdown.tsx` | Time control, the main choice, is hidden behind a dropdown. Selected options are not exposed to assistive tech (0 elements with a pressed or radio state). | Show time controls directly, as radio groups. |
| F34 | P2 | `GameHistoryTable.tsx:146` | The "Accuracy" column holds a "Review" button. There is no accuracy data. After beating the bot, history still says "No games yet" because only online games are saved to it. | Remove the column. Say "Online games appear here". |
| F35 | P2 | `GameSidebarFooter.tsx`, `about/page.tsx:264` | Draw and Resign are always disabled. "Join Discord", "Send feedback" and the teaser's play icon do nothing. The sidebar lists Training, Stats and Rankings, which don't exist. | Hide them, per your decision. |
| F42 | P2 | `features/home/components/LoggedOutLanding.tsx` | The landing page for a chess game shows no chessboard, although `TODO.md` asks for one. It is a headline beside icon cards. "Currently playable" lists "Bot and variants evolving", which isn't playable. | Lead with a live board and one clear way to start. |
| F43 | P2 | `app/game/[id]/page.tsx` | If loading a game fails for any reason, including a lost connection, the screen says "Game not found." with no retry and no link out. Pressing "Refresh" mid-game replaces the board with a spinner. | Separate messages for missing and failed, with "Try again" and "Back to lobby". Refresh in the background. |
| F36 | P3 | `layout.tsx:18`, `about/page.tsx` | The browser title is "Supechess 3D" on every page. About has no `h1`. The start overlay says "Lets begin". | Correct the copy and give each page its own title. |

### Responsive and touch

| ID | P | Where | What is wrong | Fix |
|---|---|---|---|---|
| F37 | P1 | `GameTable.tsx:10` | On a phone held sideways (812×375) the board shrinks to 163px, with squares of 20px. It is unplayable. Player names are cut to one letter. | Landscape layout with the board at full height and players beside it. |
| F38 | P2 | Header, lobby, setup | Controls below 44px: header icons 40, "New Game" 36, "Join" 36, code field 36, "Refresh" 30. All pass the WCAG AA minimum of 24. | 44px minimum on touch screens. |
| F39 | P3 | `NewOnlineGameShell.tsx`, `PlayAiClient.tsx` | On phones a non-interactive board fills the first screen, then bot setup scrolls past it on load. | Put setup first. Shrink or drop the preview. |

Portrait board size is good: 44px squares at 375px and 92px at 768px. There is no sideways scrolling.

### Motion

What animates now: the start overlay, the Play menu, hover colours, pulsing dots, a spinner and the menu icon. Everything else switches instantly.

| Before | After | Why |
|---|---|---|
| Pieces change square with no movement | `transform` transition, about 180ms, strong ease-out | Shows where the piece came from |
| 68 uses of bare `transition` | Name the properties, for example `transition: background-color 150ms ease` | Bare `transition` covers layers nobody intended to animate |
| No pressed state anywhere | `transform: scale(0.97)` on `:active`, 120ms | Confirms the press was registered |
| Start overlay is a 1500ms keyframe over the board | Under 400ms, beside the board | It costs White clock time |
| Dialogs and the promotion picker appear instantly | Dialogs: scale from 0.96 with fade, 200ms in, 150ms out. Promotion: from its square | Explains where they came from |
| Drag preview moves with `left` and `top` | `transform: translate3d(...)` set directly | Avoids layout work on every pointer move |
| 0 rules for `prefers-reduced-motion` | Instant moves, short fades kept | Required for motion-sensitive players |
| Hover effects also fire on touch | Wrap in `@media (hover: hover) and (pointer: fine)` where needed | Prevents hover sticking after a tap |

### Performance

| ID | P | Where | What is wrong | Fix |
|---|---|---|---|---|
| F40 | P2 | `useGameClocks.ts:49`, `app/game/[id]/page.tsx` | The clock updates state on the whole game page four times a second, re-rendering all 64 squares. Dragging also re-renders the board on every pointer move. This will make 60fps hard once pieces animate. | Move the ticking into the clock component. Memoise squares. Drive drag directly on the element. |
| F41 | P3 | `frontend/superchess-web/public/images/about/` | 6 MB of artwork. `superchess-teaser.png` (1.7 MB) is not used anywhere. | Convert to WebP or AVIF and remove the unused file. |

## Scores

### Technical audit

| # | Dimension | Score | Key finding |
|---|---|---|---|
| 1 | Accessibility | 1 / 4 | A game cannot be played without a pointer |
| 2 | Performance | 2 / 4 | Clock ticks re-render the entire board |
| 3 | Theming | 1 / 4 | One theme, hard-coded colours in 13 files |
| 4 | Responsive design | 1 / 4 | Phones lose the game panel; landscape is unplayable |
| 5 | Implementation integrity | 2 / 4 | Dead controls, duplicate tokens, mislabelled column |
| | **Total** | **7 / 20** | **Poor** |

### Design critique

| # | Heuristic | Score | Key issue |
|---|---|---|---|
| 1 | Visibility of system status | 1 | No check state, silent failures, misleading clock |
| 2 | Match with the real world | 2 | Coordinates in place of chess notation |
| 3 | User control and freedom | 1 | No cancel while waiting, no Escape, dead-end game over |
| 4 | Consistency and standards | 2 | "New Game" does two different things |
| 5 | Error prevention | 2 | Legal moves are enforced, but off-turn dragging misleads |
| 6 | Recognition over recall | 2 | Hover-only descriptions, hidden time controls |
| 7 | Flexibility and efficiency | 1 | No keyboard play or shortcuts |
| 8 | Aesthetic and minimalist design | 2 | Tidy but generic, with nested cards |
| 9 | Error recovery | 1 | Errors missing or raw |
| 10 | Help and documentation | 1 | Modes and bot levels barely explained |
| | **Total** | **15 / 40** | **Poor** |

Finding counts: 2 P0, 16 P1, 22 P2, 3 P3.

### Who gets hurt most

- **The fast player** (your main audience): can't see move hints at a glance, reads raw coordinates, and loses clock time to the intro.
- **The phone player:** can't share an invite, see the moves, or start another game without going through the menu.
- **The keyboard or screen-reader player:** can sign in and start a game, then can't make a move.

## What to keep

- **Moves appear instantly**, before the server confirms. Animation must not slow this down.
- **Both drag and tap-to-move work**, and a drag only starts after 8px, so taps aren't mistaken for drags.
- **Legal-move logic is accurate.** The display can rely on it.
- **Sounds are well chosen** and distinguish check, capture, castling and promotion.
- **Board size and portrait spacing** are right, and the board stays the largest thing on screen.
- **Clocks use fixed-width digits**, so they don't jitter.

## Found along the way

These are outside a presentation-only job. I haven't touched them.

1. **A brand-new database can't register users.** Migrations `20260518120000` and `20260518123000` have no Designer file, so Entity Framework skips them and their columns are never created. Databases that already have the columns are not affected. I added the columns by hand in my test database only.
2. **Reconnecting may lose the game** (F25). A player whose connection blips could stop receiving moves while still seeing "Connected". Worth testing and fixing soon.
3. **One frontend test already fails:** "allows white pawn to capture enemy diagonally" in `utils/board/interactions.test.ts`. The code is right and the test is wrong: its black knight on d3 puts White's king in check, so capturing the knight really is the only legal pawn move. The other 16 frontend tests and all 47 engine tests pass.
4. **`npm ci` reports 26 known vulnerabilities**, 4 of them critical.
5. **The current pieces carry a Creative Commons attribution licence**, and the app shows no credit. Keeping them as an option means adding one.

## Open questions for later phases

- **Premoves** need new move-handling behaviour, which your ground rules exclude. I plan to leave them out and fix the misleading off-turn dragging instead.
- **Promotion in the move list:** the API doesn't return which piece a pawn became. I can read it from the board for recent moves, but older ones may show as "e8=?" unless the API adds it.
- **Resign and draw** stay hidden until the server supports them.
