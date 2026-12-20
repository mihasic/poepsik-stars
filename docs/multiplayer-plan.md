# Public multiplayer

One WebSocket lobby owns the roster, readiness and Control simulation. Running the same code in Vite and a serverless Durable Object avoids host election and prevents a browser going into the background from suspending everyone's match. The lobby accepts only commands for the sender's seat and advances at 60 Hz. Clients interpolate fighter positions between full snapshots sent at 15 Hz. Full snapshots expose hidden positions to modified clients.

Disconnected players become bots immediately. No mid-match reconnect or migration. The last departure ends the match. A restart loses the lobby. Before a wider rollout, test mobile suspend, network latency, abuse limits and service costs.

## Distributed scores

Each origin and browser profile keeps a random 128-bit ID and the top 100 known online win totals plus its own in IndexedDB (stars-online). Only a winning client increments its own counter on the final match frame. Transactions serialize local writes. Peers merge maxima by ID, ignore changes to their own score, and forward changes to other connected peers. Duplicate snapshots cannot add wins. The UI shows ten leaders and the local player's total.

Seated players exchange WebRTC offers and candidates via the lobby. Direct data channels can expose network addresses to other players. No third-party STUN or TURN service is configured. If no channel opens within three seconds the lobby relays score messages over WebSocket. The lobby stores no leaderboard. Players who never overlap directly or through other peers can see different standings. Clearing site data loses the local identity. An isolated score disappears if its last copy is deleted. Scores are unverified and can be fabricated. Never use these totals to grant rewards.
