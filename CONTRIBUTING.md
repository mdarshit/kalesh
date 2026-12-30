# Contributing to Kalesh

Thanks for helping. A merged pull request goes live at https://games.mdarshit.dev within minutes, so small, tested changes
are best. For a new feature or a rule change, open an issue first so we can agree on it.

1. Fork the repo and make a branch.
2. Set it up: `npm ci`, then `npm run e2e:setup` for the browser tests.
3. Make the change, with a test for it: `tests/unit` for rules and the server, `tests/e2e` for what a player sees. A new
   file in `tests/e2e` is picked up by itself.
4. Run `npm test`, and the browser tests your change touches, for example `npm run e2e -- lobby`.
5. Open a pull request against `main`. All checks must pass. On your first one they wait for a maintainer to start them.

`fx` measures animation timing and sometimes fails on a busy machine. It does not block a merge.

## Things to keep

- Never show a player another player's hand, on screen or in what the server sends.
- Rules live in `src/game` and are described in `docs/rules.md`. Change both together, and the list of tests in
  `docs/rules-coverage.md`.
- Rooms are saved as JSON and survive a deploy. A new version must be able to read rooms saved by the one before.
  Say so in the pull request if the version before could not read rooms saved by the new one: that makes going back harder.
- Ask before adding a dependency. The server has one (`ws`).
