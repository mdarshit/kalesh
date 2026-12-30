# Kalesh

A shedding card game for friends: online rooms by link, or solo against bots. Play it at https://games.mdarshit.dev.

Node 22 server (TypeScript run directly), React web app built with Vite, SQLite for rooms and seats. The rules are in
[docs/rules.md](docs/rules.md). Want to change something? See [CONTRIBUTING.md](CONTRIBUTING.md).

## Run it

You need Node 22.18 or newer.

    npm ci
    npm run build          # web app into dist/web
    npm start              # http://localhost:3000

For work on the web app, run `npm run dev:server` and `npm run dev:web` side by side.

With Docker instead (Node is still needed for the web app build):

    npm ci && npm run build
    docker build -t kalesh .
    docker compose up -d   # http://localhost:3210, rooms kept in a volume

## Test it

    npm test               # type check and unit tests
    npm run e2e:setup      # once: fetches the browser for the tests into .e2e/
    npm run e2e            # browser tests at several screen sizes; pictures in test-results/e2e
    npm run e2e -- solo    # one test

On a fresh Linux machine use `npm run e2e:setup -- --with-deps`, which also installs system libraries (asks for sudo).

## How a change goes live

1. A pull request runs all the checks on GitHub.
2. Merging it into `main` builds a new image.
3. The server picks the image up within a minute and restarts with it. Rooms are saved, and players reconnect by
   themselves. If the new version does not start properly, the server goes back to the one before.

https://games.mdarshit.dev/version shows the commit that is live.

## Do not remove public/sw.js

An older site at the same address left a service worker in visitors' browsers that shows them the old game from its
cache. `public/sw.js` clears it. Keep serving it until about mid-2027.

## Licence

MIT, see [LICENSE](LICENSE). The fonts in `public/fonts` have their own licence (SIL Open Font License), next to each font.
