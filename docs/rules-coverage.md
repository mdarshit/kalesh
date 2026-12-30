# Rules coverage

Each Classic, Brutal and Two Sides rule in docs/rules.md and the tests that check
it. Unit tests are in `tests/unit/` (`npm test`); the long-run simulation is
`npm run sim` (seeded bot games with random house rules, all three decks); the
browser tests are in `tests/e2e/` (`npm run e2e`). Teams (M1) come later and have
no tests yet.

| Rule | Tests |
|---|---|
| D1 Classic 108 | cards: `classic deck has 108 cards (D1)` |
| S1 2-10 players, 7 cards | setup: `deals 7 each and the left of the dealer starts (S1, S2)` |
| S2 left of dealer, clockwise | setup: `deals 7 each and the left of the dealer starts (S1, S2)` |
| S3 dealer random, then moves | setup: `the first dealer comes from the seed (S3)`, `next round moves the dealer and keeps scores (S3)` |
| S4 start card is a number | setup: `start card is always a number card by default (S4)` |
| S5 older start rules | setup: `older start rules: a draw2 start card makes the first player draw 2 and miss the turn (S5)` |
| T1 matching, wild colour | setup: `match by colour, by face, or wild (T1)`; turns: `wild needs a colour (A2)` |
| T2 may draw anyway | turns: `draw 1, not playable: the turn passes (T3)`; bots: `every bot move is legal` (bots draw with playable cards in hand) |
| T3 draw 1, play or keep | setup: `only the drawn card may be played while a drawn card is pending (T3)`; turns: `draw 1, playable: pending drawn; keep passes the turn (T3)`, `draw 1, not playable: the turn passes (T3)` |
| T5 reshuffle, nothing to draw | turns: `empty deck reshuffles the discard except the top (T5)` |
| T6 everyone blocked | turns: `everyone passing with nothing to draw ends the round, lowest hand wins (T6)` |
| T7 two players, Reverse = Skip | turns: `with two players reverse acts like skip (T7)` |
| A1 Skip, Reverse, Draw Two | turns: `skip: next player loses the turn (A1)`, `reverse flips direction (A1)`, `draw2 without stacking: next draws 2 and is skipped (A1)` |
| A2 Wild | turns: `wild needs a colour (A2)` |
| A3 Wild Draw Four legality | setup: `wild4 is refused while holding the colour, allowed without it (A3)`; wilddraw: `a Wild Draw Four is refused while you hold the colour in play (A3)`, `a Wild Draw Four makes the next player draw 4 and lose the turn at once (A3)` |
| C1 to C3 removed (2026-12-11) | wilddraw: `the rules have no challenge setting, and an old saved one is dropped`, `nobody's view shows another player's hand`, `a challenge left open in an old save is settled as taken`; protocol: `challenges are gone: an old setting is dropped, and challenge or accept is not a move` |
| C4 stacked needs no colour check | wilddraw: `with stacking on, the next player may stack on a Wild Draw Four (H1)` |
| K1 call with 2 / after 1 | view: `Kalesh can be called on your turn with 2 cards (K1)`; kalesh: `call with 2 cards counts only when the turn ends with 1 (K1)`, `right after dropping to 1 the player may still call (K1)`, `calling is refused without 2 cards on your turn` |
| K2 catch until next acts | kalesh: `uncalled last card: any other player can catch until the next player acts (K2)`, `catch after the next player acts is refused (K2)` |
| K3 grace | kalesh: `catch grace allows 3 more seconds (K3)` |
| K4 swap/pass to 1 | kalesh: `a 7 swap that leaves one card needs a call too (K4)` |
| Forgot to call: Draw 2 at once | kalesh: `auto_draw2: ending a turn on one uncalled card draws 2 at once` |
| E1 last-card draw | scoring: `last card draw2 still makes the next player draw before scoring (E1)` |
| E2 standard and lowest scoring | cards: `card points (E2)`; scoring: `standard scoring: winner scores the other hands (E2)`, `standard scoring: 500 ends the game (E2)`, `lowest scoring: everyone adds their own hand; at 500 the lowest total wins, ties share (E2)` |
| E5 single round | scoring: `single round ends the game after one round (E5)` |
| H1 stacking | turns: `stacking same_card: draw2 on draw2 adds up; drawing takes the whole stack (H1)`, `stacking higher: wild4 on draw2 allowed, draw2 on wild4 refused (H1)` |
| H2 7-0 | turns: `7 swaps with the target (H2)`, `0 passes every hand one seat along (H2)` |
| H3 jump-in | setup: `not your turn: nothing is playable unless jump-in allows an identical card (H3)`; turns: `jump-in with an identical card takes the turn (H3)`, `jump-in refused while a stack is pending (H3)` |
| H4 draw rule | turns: `draw until playable stops at the first playable card (H4)` |
| H5 force play | turns: `force play refuses keep (H5)` |
| H6 challenges removed | see C1 to C3 |
| H7 catch window | kalesh: `catch grace allows 3 more seconds (K3)` |
| H8 turn timer, takeover | timer: `timeout before the deadline is refused`, `timeout with nothing pending draws and passes, keeping a playable card (H8)`, `timeout with force play plays the drawn card; a wild gets the colour held most (H8)`, `timeout during a stack draws the stack (H8)`, `two timeouts in a row make the seat away; back clears it (H8)`, `a move made for an away seat by a bot does not bring it back`, `a fresh deadline starts when the turn moves on` |
| Z1-Z4 bots | bots: `every bot move is legal`, `bots see only their view`, `normal keeps wilds for last`, `normal picks the colour it holds most`, `hard picks a colour the next player lacks`, `no bot bluffs a wild4`, `normal stacks when it can`, `normal aims a 7 at the player with the fewest cards`, `normal calls Kalesh with 2 cards and catches a player who forgot` |
| D3 Brutal 168 | cards: `brutal deck has 168 cards (D3)`; setup: `a Brutal game plays by its fixed rules whatever the house rules say (B1, B5, T4)` |
| T4 draw until playable, must play | brutal: `draw until a playable card, then it must be played (T4)` |
| T5 knocked-out cards reshuffled | brutal: `25 cards puts a player out; their cards come back at the next reshuffle (B6, T5)` |
| A6 Skip Everyone | brutal: `Skip Everyone: the same player plays again (A6)` |
| B1 stacking by value, any colour | cards: `Brutal card values: draw values (B1) and points (E4)`; brutal: `stack with any draw card of equal or higher value, any colour; nothing else while a stack waits (B1)`, `drawing a stack takes the whole total and loses the turn (B1)` |
| B2 Wild Reverse Draw 4 | brutal: `Wild Reverse Draw 4 reverses first; the next player in the new direction faces the stack (B2)` |
| B3 Discard All | brutal: `Discard All puts every card of its colour under it; their actions do not act (B3)`, `emptying the hand with Discard All wins (B3, B7)` |
| B4 Colour Roulette | brutal: `roulette: the next player names a colour, reveals until it comes, keeps them, loses the turn (B4)`, `roulette stops when nothing is left to reveal (B4)`, `timeout on a roulette names the colour held most (H8)` |
| B5 7 and 0 always on | brutal: `7 swaps, 0 passes, a last 7 or 0 wins and swaps nothing (B5)`, `the 0 passes among players still in; a 7 cannot target an out player (B5, B6)` |
| B6 mercy rule, host limit | brutal: `25 cards puts a player out; ...`, `the host's limit is used: 20 knocks out at 20, 30 at 30 (B6)`, `out seats never get the turn: ...`, `a 30-card stack is drawn in full before the knock-out (R5)`, `the reveal finishes before the mercy check (R5)` |
| B7 last player left | brutal: `the last player left wins the round (B7)`, `two players: a knock-out ends the round`, `two players left: Reverse acts like Skip, as with two players (T7, B6)` |
| K4 Discard All to 1 | brutal: `down to one card by Discard All needs a call (K4)` |
| E1 Brutal last cards | brutal: `a last draw card still makes the next player draw, stack included (E1)`, `a last-card roulette does nothing (E1)` |
| E4 Brutal scoring | brutal: `Brutal: one round, or first to 500 with points; out players score nothing (E4)`, `Brutal has no lowest-total scoring: it plays to 500 instead (E4)` |
| H8 Brutal timeouts | brutal: `timeout plays the drawn card; a drawn 7 swaps with the fewest cards among players still in (H8)`, `timeout on a roulette names the colour held most (H8)` |
| D2 Two Sides 112, two faces | cards: `two sides deck: 112 cards, each face count per side (D2)`, `light and dark faces are paired by the seed (D2)`; setup: `Two Sides starts light side up on a light number card; every card has two faces (S4, S6, D2)` |
| S6 Two Sides starts light; no older start | setup: `Two Sides starts light side up ... (S4, S6, D2)`, `Two Sides has no older start rules (S5 is Classic only)`; decks: `Two Sides starts at 500 and turns Older start off (S6)` |
| A1 Draw One, Draw Five | twosides: `Draw One and Draw Five: the next player draws that many and loses the turn (A1)` |
| A3 Wild Draw Two legality | twosides: `Wild Draw Two is legal only without the colour in play (A3)` |
| A4 Wild Draw Colour | twosides: `Wild Draw Colour: draw until the colour, keep them all, lose the turn; stops when nothing is left (A4)`, `Wild Draw Colour follows the Wild Draw Four legality (A4)`, `stacking values ...; Wild Draw Colour never stacks (H1, A4)` |
| A5 Flip | twosides: `Flip turns every card; the new top does not act; the next player plays (A5)`, `Flip onto a wild: the flipper names the colour, then the next player plays (A5)`, `two Flips bring back the same light faces, in the same places (A5)`, `a jump-in Flip flips (A5, H3)`, `going out on a Flip ends the round without flipping`; e2e: `twosides` |
| A6 Skip Everyone (dark side) | twosides: `Skip Everyone on the dark side: everyone else is skipped, the same player plays again (A6)` |
| A7 faces down seen, privacy | view: `a seat sees the down faces of the others' cards in order, never their up faces or ids (A7, F2)`, `the deck's top card shows its down face (A7)`, `privacy mode hides the others' down faces, not the deck's (A7)`; room: `the view message carries side, backs and deckBack; events carry only the faces up (A7, F2)`; e2e: `twosides` |
| C4 stacked Wild Draw Two | twosides: `a Wild Draw Two stacks on a Wild Draw Two, whatever the next player holds (H1)` |
| H1 Two Sides stack values | cards: `Two Sides values: draw values (H1) and points by the face up (E3)`; twosides: `stacking values Draw One 1, Wild Draw Two 2, Draw Five 5; Wild Draw Colour never stacks (H1, A4)` |
| H2 7-0 has only 7s | twosides: `7-0 in Two Sides: a 7 swaps hands; there are no 0 cards (H2)` |
| E1 Two Sides last cards | twosides: `a last-card Draw Five or Wild Draw Colour still makes the next player draw before scoring (E1)` |
| E3 Two Sides scoring | cards: `Two Sides values: ... points by the face up (E3)`; scoring: `Two Sides scores the side up at the end (E3)` |
| T5 reshuffle keeps the side | twosides: `a reshuffle keeps the side up (T5)` |
| H8 Two Sides timeout | twosides: `timeout while naming the colour after a Flip names the colour held most (H8)` |
| Z1-Z4 Two Sides bots | bots: `bots finish Two Sides games at every level (Z1 to Z4)`, `a bot names a colour after flipping onto a wild`, `no bot bluffs a Wild Draw Two or a Wild Draw Colour (Z4)`, `hard plays a Flip when the next player's faces down are a weak hand (A7)` |
| Two Sides rooms and saves | room: `a Two Sides room plays a round to the end`, `a saved Two Sides game resumes on the dark side`; solo: `a saved Two Sides solo game resumes on the dark side and bots play it to the end` |
| F1 seeded, seed private | rng: `same seed, same numbers`, `state round-trips`; setup: `the first dealer comes from the seed (S3)` |
| F2 views hide hands | view: `a view never shows another hand (F2)`, `a drawn card id is shown only to its owner`, `own hand and discard show only the face up`; cards: `Two Sides card ids say nothing about either face (F2)` |

## Invariants

| Invariant | Where |
|---|---|
| Every card id in exactly one place; total stays 108 (Brutal: 168, Two Sides: 112, set-aside cards included) | `tools/autoplay.ts` check after every move (`npm run sim`, bots: `every bot move is legal`); turns: `same play twice: the second is refused and no card is duplicated` |
| The reducer never changes its input | turns: `apply never mutates its input` |
| The player on turn always has a move | `tools/autoplay.ts` ("has no move") |
| No game gets stuck | `tools/autoplay.ts` (3,000 moves a round, 60 rounds a game) |
| Two Sides: every card keeps both faces; no face of the other side is ever up | `tools/autoplay.ts` check after every move |
