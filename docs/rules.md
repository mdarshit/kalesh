# Kalesh rules

Kalesh is our own card-shedding game: be the first to play every card in your
hand. These are the rules the game enforces, in plain English. The rule ids
(D1, T3 and so on) are used in docs/rules-coverage.md, which lists the tests
for each one. "R1" to "R11" are open points settled on 2026-11-27.

## Decks

- **D1 Classic, 108 cards.** Red, yellow, green, blue. Each colour: one 0,
  two each of 1 to 9, two Skip, two Reverse, two Draw Two. Plus 4 Wild and
  4 Wild Draw Four.
- **D2 Two Sides, 112 two-faced cards.** Light faces (red, yellow, green,
  blue): two each of 1 to 9, Draw One, Reverse, Skip and Flip per colour, plus
  4 Wild and 4 Wild Draw Two. Dark faces (pink, teal, orange, purple): two
  each of 1 to 9, Draw Five, Reverse, Skip Everyone and Flip per colour, plus
  4 Wild and 4 Wild Draw Color. Light and dark faces are paired by a seeded
  shuffle when the game starts; the pairing stays all game.
- **D3 Brutal, 168 cards.** Red, yellow, green, blue. Each colour: two each of
  0 to 9, three Draw 2, two Draw 4, three Skip, two Skip Everyone, three
  Reverse, three Discard All. Plus 8 Wild Reverse Draw 4, 4 Wild Draw 6,
  4 Wild Draw 10, 8 Wild Color Roulette.
- Every card has its own id, so duplicates are distinct.

## Setup

- **S1** 2 to 10 players, 7 cards each.
- **S2** The player left of the dealer starts; play goes clockwise.
- **S3** The first dealer is random (seeded); the dealer moves one seat
  clockwise each round (R4).
- **S4** Start card: the top card is turned; if it is not a number card it
  goes back at a random place in the deck and the next is turned. (Two Sides:
  the light face counts.)
- **S5** Classic "older start rules" option: Draw Two, the first player draws
  2 and misses the turn; Skip, the first player is skipped; Reverse, the dealer
  starts and play goes the other way; Wild, the first player picks the colour;
  Wild Draw Four, back in the deck and turn again.
- **S6** Two Sides starts light side up.

## A turn

- **T1** Play one card that matches the top card by colour, number or symbol,
  or a wild. After a wild, the chosen colour is the colour in play.
- **T2** You may draw instead, even when you could play.
- **T3** Classic and Two Sides: draw 1. If it is playable you may play it at
  once (only that card) or keep it; otherwise the turn passes.
- **T4** Brutal: draw until you draw a playable card, then you must play it.
- **T5** When the deck runs out, the discard pile (all but its top card) is
  shuffled into a new deck (Brutal: with any knocked-out players' cards). If
  there is still nothing to draw, the turn passes.
- **T6** If everyone in a row passes with nothing to draw, the round ends and
  the lowest hand total wins it. (Not in the brief; it only stops a game that
  could never finish otherwise.)
- **T7** With two players, Reverse acts like Skip.

## Action cards

- **A1** Skip: the next player loses their turn. Reverse: the direction flips.
  Draw Two, Draw One, Draw Five: the next player draws that many and loses
  their turn.
- **A2** Wild: the player picks the colour.
- **A3** Wild Draw Four (Classic) and Wild Draw Two (Two Sides) are legal only
  if you hold no card of the colour in play (cards of other colours with the
  same number or symbol do not count). The server refuses the play otherwise
  (R1). The next player draws 4 or 2 and loses their turn. There is no
  challenge: it was removed on 2026-12-11 because it showed one player
  another's whole hand.
- **A4** Wild Draw Color (Two Sides): the same rule as A3. The next player
  draws until they draw the chosen colour, keeps them all and loses their
  turn. It never stacks. If nothing is left to draw,
  drawing stops.
- **A5** Flip: the discard pile, the deck and every hand turn to the other
  side. The card now on top does not act; if it is a wild, the player who
  played Flip picks the colour. Then the next player plays.
- **A6** Skip Everyone (Two Sides dark side, Brutal): everyone else is skipped
  and the same player plays again.
- **A7** Two Sides: everyone sees the inactive face of each other player's
  cards, in the order they hold them (the order received), and of the top
  card of the deck.

- **C4** A Wild Draw Four (or Two) played onto a stack needs no colour check
  (R2). (C1 to C3, the challenge, were removed on 2026-12-11.)

## Last-card call

- **K1** The "Kalesh!" button is live on your turn when you hold 2 cards, and
  right after your hand drops to 1. A call made with 2 cards counts only if
  you end the turn with 1.
- **K2** Holding 1 card without calling, you can be caught by any other
  player until the next player plays or draws. Caught: draw 2.
- **K3** Host option: 3 extra seconds of grace after the next player acts.
- **K4** A hand that drops to 1 card through a 7 swap, a 0 pass or Discard
  All must call too (R11).

## Brutal only

- **B1** Stacking is always on: when a draw card targets you, you may play any
  draw card of equal or higher value (Draw 2 = 2; Draw 4 and Wild Reverse
  Draw 4 = 4; Wild Draw 6 = 6; Wild Draw 10 = 10), whatever its colour (R9).
  The value adds to the total and the stack passes on. While a stack is
  pending these are your only plays. Otherwise draw the whole total and lose
  your turn.
- **B2** Wild Reverse Draw 4 reverses first, so the next player in the new
  direction faces the stack. With two players that is the other player.
- **B3** Discard All also discards every other card of its colour from your
  hand (under it; their actions do not act).
- **B4** Wild Color Roulette: the next player names a colour, then reveals
  cards until that colour appears, keeps them all and loses the turn; that
  colour is in play. Reshuffle if needed; stop if nothing is left.
- **B5** 7: swap hands with a player you choose. 0: everyone passes their hand
  to the next player in the current direction. If the 7 or 0 was your last
  card, you win and nothing is swapped.
- **B6** Mercy rule: after hands change, a player with 25 or more cards is out
  for the round (host option: 20, 25 or 30; 25 by default). Their cards are set aside and shuffled in at the next
  reshuffle. A stack, a roulette reveal or a draw-until-playable finishes
  before the check (R5).
- **B7** Win: empty your hand, or be the last player (or team) left.

## End of round and scoring

- **E1** A draw card played as your last card still makes the next player
  draw before scoring, with no stacking; those cards count.
  A last-card Wild Color Roulette does nothing (R3).
- **E2** Classic: the winner scores the cards in every other hand (numbers at
  face value; Skip, Reverse, Draw Two 20; Wild, Wild Draw Four 50). First to
  500 wins. Option: everyone keeps their own hand total; when anyone reaches
  500 the lowest total wins (ties share the win).
- **E3** Two Sides: score the side that was up at the end. Light: numbers face
  value, Draw One 10, Reverse/Skip/Flip 20, Wild 40, Wild Draw Two 50. Dark:
  numbers face value, Draw Five 20, Reverse 20, Skip Everyone 30, Flip 20,
  Wild 40, Wild Draw Color 60. First to 500.
- **E4** Brutal: one round by default. Option: points (numbers face value,
  coloured actions 20, wilds 50), first to 500. Knocked-out players' cards do
  not score (R6).
- **E5** Any deck can be set to a single round.

## House rules (Classic and Two Sides; defaults in brackets)

- **H1** Stacking [off]: off, same card only (same symbol, any colour), or any
  draw card of equal or higher value (Two Sides values: Draw One 1, Wild Draw
  Two 2, Draw Five 5).
- **H2** 7-0 [off]: 7 swaps with a chosen player, 0 passes every hand along.
  (Two Sides has no 0 cards.)
- **H3** Jump-in [off]: anyone may play an identical card (same colour and
  same number or symbol, no wilds) out of turn; play continues from them. Not
  while a stack or a colour pick is pending. The first move to
  reach the server wins.
- **H4** Draw rule [draw 1]: draw 1, or draw until playable (you may keep it
  unless force play is on).
- **H5** Force play [off]: a playable drawn card must be played.
- **H6** Challenges: removed on 2026-12-11.
- **H7** Catch window [until the next player acts] or plus 3 seconds (K3).
- **H8** Turn timer [30 s]: off, 15, 30 or 60, for every deck (R7). On
  timeout: draw a pending stack; for a pending colour, pick the
  colour you hold most of; for a drawn playable card, keep it (play it with
  force play or in Brutal); a pending 7 picks the player with the fewest
  cards; otherwise draw per the draw rule and pass (R8). After two missed
  turns in a row a bot plays the seat until the player is back ("I'm back",
  or any move). A seat left empty in a game is played by a bot at once.

## Teams

- **M1** 4 or 6 players; partners sit opposite (6 players: three teams of
  two). A team wins the round when either partner goes out and scores the
  cards in opponents' hands only. Teams work with every deck; in Brutal a
  partner plays on if the other is knocked out (R10).

## Bots

- **Z1** Easy plays a random legal card and a random colour.
- **Z2** Normal keeps wilds for last, picks the colour it holds most of,
  targets the player with the fewest cards, stacks when it can, catches.
- **Z3** Hard also uses the played-card counts and the colours each player
  failed to follow.
- **Z4** Bots use only what their seat can see and never bluff.

## Fairness

- **F1** All randomness comes from a seeded ChaCha20 generator; the seed never
  leaves the server.
- **F2** A player's view never contains another player's hand (Two Sides:
  inactive faces only).
