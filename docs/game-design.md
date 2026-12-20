# Poepsik Stars

This is the living record of what players should experience. Update it alongside changes to rules, controls, presentation or scope. Move confirmed decisions out of the provisional section and record why significant rules change.

## Agreed direction

- Play in a browser on phones, tablets and laptops. Touch alone must support a full match. Laptops must work without touch, including keyboard-only play. Touchscreen laptops should accept either input method without a settings change. Keep the arena and controls usable after resizing or rotating the screen.

- A browser arena game with the quick movement, aiming and short team fights familiar from mobile arena brawlers. Brawl Stars is a genre reference. The game's distinctive mechanics and identity remain open.
- Prioritize a playable local game. Use simple, replaceable original characters while testing the rules. Give them more individual identities in a later pass.
- Plan for human opponents and teammates online. The first version must support a complete match without other people, accounts or matchmaking.

- Control exactly one fighter. Bots control every other fighter in local play. Support both arrow keys and WASD for movement. Fighters turn toward their movement and retain their heading when stopped. Space shoots forward.
- Use smaller fighters on a larger scrolling map. Follow the controlled fighter and let players hide from opponents in bushes.

- Dress each monkey fighter in a cat costume with pointed ears. Keep the upright stance, visible limbs and distinct features while keeping the teams easy to recognize.
- Every fighter, including bots, starts with three shots. Every second of match time adds one round to each fighter’s supply, including during respawn. Ammo caps at three. The first sausage per life adds five current and maximum HP. Every sausage doubles current shot damage until elimination.

## Provisional first playtest — Relay Bay

Try one shared objective to see whether players can read a fight, use cover and coordinate with a teammate. All values below are tuning choices.

- One player joins blue with one automated teammate against two automated coral opponents. The overhead view follows the local fighter and stops scrolling near the edges. Fighters are about 30% smaller than in the first layout so there is more room to dodge. A gold marker identifies the local player. Team colors carry through characters, shots, scores and ring control.
- Show the objective and controls before play. Start on request. Move in eight directions with WASD or the arrow keys and aim independently with the pointer. Hold primary fire to shoot repeatedly. Hold Space for repeated forward shots. Move the mouse in the desired firing direction. While firing, keep that heading until the mouse moves again, even when walking, scrolling or waiting for ammo. The cursor’s location never sets aim. Walking without firing restores movement-facing. Right-stick fire uses the stick direction. Show touch drag feedback and adapt control hints to the input in use. On touch screens drag on the left to move and on the right to aim and fire.
- A single central ring awards one second of progress per second with at least one teammate inside and no rival inside. Count character centers. Extra teammates do not accelerate scoring. Empty and contested rings award nothing. Keep earned progress when control changes.
- Display both totals and distinguish neutral, contested and controlled states. At 30 cumulative seconds freeze the result, announce victory or defeat and offer a fresh match.
- Control and Team KO span 40 by 26 units. Solo and Worstjesjacht span 80 by 52. The control ring radius is 2.6 units. Fighter collision radius is 0.17 units. Fourteen solid barriers block movement and shots. Fighters can pass through each other. Movement speed is 3.75 units per second.
- Walk through bushes to hide from opposing fighters. Allies remain visible. Rivals within two units can spot a concealed fighter. Shooting exposes the shooter for one second. Projectiles travel through bushes and can hit hidden fighters. Bots follow the same visibility rules as the player. The HUD marks concealment.
- Everyone starts with ten HP. A hit deals one damage, doubled after five units of travel. Five hits automatically upgrade the next shot to five times damage. A super hit displays “super hit!” for the player and refunds half the charge. A miss spends the charge. All damage multipliers stack. Shots travel 7.5 units per second up to 10 units and ignore allies. Allow about 3.5 shots per second for the player and 1.9 for bots to give beginners room to react.
- Plain curved sausages mark health pickups. Fired rounds look like smaller sausages with team-colored trails. The HUD shows the cumulative damage multiplier. Each shot costs one round, even on a miss. Respawning preserves ammo. The HUD shows the exact number of shots available.
- In Solo, the two nearest living bots that can see the human player may seek them out. In combat they attack the nearest visible opponent with a clear shot, including each other. A rival bot wins a tie with the player. All remaining bots target other visible bots. Equal distances favor the lower player ID.
- In Worstjesjacht (2v2), each pickup scores one team point immediately. The first team to 30 wins. Every ten seconds all living fighters eat their carried sausages and receive the usual bonuses. Elimination clears carried sausages and bonuses but preserves team points. Ten sausages start on the map and up to one per second replenishes them. Bots seek the nearest sausage. The HUD arrow points toward the nearest pickup.
- In other modes, three sausages start at random sites. While fewer than four remain, new sausages appear at open sites at random intervals of four to six seconds. Bots lead moving targets. Each bot has a 55% chance per incoming shot to try a sidestep after 0.25–0.35 seconds if space allows. Unboosted bots with three or fewer HP seek the nearest sausage before returning to the fight.
- The monkeys have round ears, pale muzzles and curled tails. Their team-colored cat suits have pointed hood ears, white paws and bell collars. Stripes, a bow, spots and a crest distinguish the four hoods. These differences are cosmetic. Sand paths and grass are equally traversable. Dark green foliage marks concealment and raised purple stone marks solid cover.
- Show remaining health. At zero, remove the fighter from combat and scoring for 2.5 seconds, then return them at full health near their team's edge. Show the player's respawn countdown.
- Pause with Escape or the on-screen button and resume on request. Pause when the window loses focus.

## Later decisions

- Let remote players occupy team positions and agree on hits, time, score and results. Decide how to handle joining, disconnections, replacement bots and pauses before online play.
- Playtest whether the ring encourages movement or stalemates. Decide whether rounds need a time limit, a tie rule or a different objective.
- Explore distinct silhouettes, abilities and a visual theme after testing readability. Character progression, additional modes and matchmaking are undecided.

## Online Control

Play Online joins one public lobby. Two to four people ready up, with bots filling empty seats. Unready players have 60 seconds to confirm. Late arrivals can join when the match ends and space opens. A guest leaving gives the fighter to a bot. One browser hosts the match. If the host leaves, the match ends without a result and the remaining players regroup. After the result, ready up again for a rematch. The lobby displays online wins shared between browsers. These matches do not affect trophies, streaks or shop rewards.
