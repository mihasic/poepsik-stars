# Poepsik Stars

Run `npm ci`, then `npm run dev`. Use `npm test` and `npm run build` for checks.

Keep [game design](docs/game-design.md) current with gameplay changes. Keep technical decisions here.

The local host advances game.js at 60 Hz. Each tick takes commands keyed by player ID with movement (x,z), aim (dx,dz) and fire. Bots produce the same commands. State is plain JSON. Three.js reads it in main.js.

## Multiplayer

Open the game over HTTPS or localhost in two separate browser profiles. Choose Play Online and Ready in both. Keep the host tab active. Tabs sharing an IndexedDB profile share a player ID and cannot occupy multiple seats.

The static build uses Trystero over public Nostr relays for discovery. No account, API key, Worker or custom server is needed. The arcade's nginx connect-src policy for /games/poepsik-stars/ must allow wss://relay.primal.net, wss://relay.snort.social and wss://relay.nostr.net. Keep this list in sync with main.js.

See [multiplayer notes](docs/multiplayer-plan.md) for hosting, leaderboard replication and limitations.
