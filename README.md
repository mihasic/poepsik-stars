# Poepsik Stars

Run `npm ci`, then `npm run dev`. Use `npm test` and `npm run build` for checks.

Keep [game design](docs/game-design.md) current with gameplay changes. Keep technical decisions here.

The local host advances game.js at 60 Hz. Each tick takes commands keyed by player ID with movement (x,z), aim (dx,dz) and fire. Bots produce the same commands. State is plain JSON. Three.js reads it in main.js.

## Multiplayer

Run `npm run dev -- --host` on a trusted LAN and open the same URL on two devices or separate browser profiles. Choose Play Online and Ready on each. Tabs sharing an IndexedDB profile share a player ID and cannot occupy multiple seats. Vite dev and preview provide a single in-memory WebSocket lobby at `/stars-v1`. No separate service is needed locally.

The static zip alone cannot host WebSockets. For public play deploy worker.js with wrangler.jsonc to a Cloudflare account with Durable Objects enabled. Check GAME_ORIGIN against the actual game origin. Set the GitHub Actions repository variable VITE_STARS_WS to the deployed wss URL including /stars-v1 before rebuilding. Allow that specific wss origin in the arcade nginx connect-src policy. Alternatively proxy /stars-v1 on the game origin with WebSocket upgrades and leave VITE_STARS_WS unset. The Worker uses a single live object with standard sockets. Connected time and simulation CPU may incur charges. Restarting it drops current matches.

See [multiplayer notes](docs/multiplayer-plan.md) for leaderboard replication and limitations.
