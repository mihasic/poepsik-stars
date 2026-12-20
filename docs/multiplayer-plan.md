# Public multiplayer

Play Online joins one public Trystero room. Nostr relays introduce browsers. Commands, frames and scores use WebRTC data channels. Peers can learn network addresses. Discovery depends on public relays, and restrictive networks can prevent direct connections because no TURN relay is configured.

Browsers prefer an active host, then the earliest reported arrival with peer ID as a tiebreaker. This assumes a connected mesh and reasonably synchronized clocks. Partial connectivity can split the lobby. The host runs Control at 60 Hz and sends snapshots at 15 Hz. Guests interpolate between snapshots. A guest who leaves becomes a bot. Losing the host ends the match without a result and remaining peers elect a new host. Backgrounding the host can stall the match.

This is casual play. Modified hosts can falsify results and snapshots expose hidden positions.

## Distributed scores

Each origin and browser profile keeps a random 128-bit ID and the top 100 known online win totals plus its own in IndexedDB (stars-online). Only a winning client increments its own counter on the final match frame. Transactions serialize local writes. Peers merge maxima by ID, ignore changes to their own score, and forward changes to other connected peers. Duplicate snapshots cannot add wins. The UI shows ten leaders and the local player's total.

Peers exchange scores on connection and after changes. Players who never overlap directly or through other peers can see different standings. Clearing site data loses the local identity. An isolated score disappears if its last copy is deleted. Scores are unverified and can be fabricated. Never use these totals to grant rewards.
