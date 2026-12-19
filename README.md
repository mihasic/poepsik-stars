# Poepsik Stars

Run `npm ci`, then `npm run dev`. Use `npm test` and `npm run build` for checks.

Keep [game design](docs/game-design.md) current with gameplay changes. Keep technical decisions here.

The local host advances game.js at 60 Hz. Each tick takes commands keyed by player ID with movement (x,z), aim (dx,dz) and fire. Bots produce the same commands. State is plain JSON. Three.js reads it in main.js. For online play move the tick loop and bot decisions to an authoritative server, validate and sequence inputs there, and send snapshots for interpolation. No transport or latency handling yet.
