# Cloudhem

**The rain has been sewn shut.** On the roof of a seed nursery, a little tailor has come to undo the work of a very diligent machine.

A single-player browser adventure in one continuous shot. Give the player a quiet minute to look around, a short fight worth replaying, and the pleasure of seeing the whole place change under their feet. The image to build toward is a gold line drawn through three charging machines. A fingertip flick, a moment of silence, then all three come apart along the same diagonal.

## The Catchloft

A roof of fired clay above a sea of cloud. At the north parapet a loom holds a belly of dark water in the sky. Huge stitches pucker its underside. Below, the gardeners have arranged hundreds of empty cups to catch a leak. Only one cup is wet.

Use metres on XZ, +Y up, +X right, north at −Z. The walkable roof spans 26 × 18 m around the origin. Clip the corners, ring the drop with a low lip, and keep movement on one plane. Build depth into the cutaway edges with hanging roots, counterweights and distant terraces.

- **South landing** at (0, 7). A tiny brass practice knot at (0, 5) blocks the loom's treadle. Show a looping floor diagram of two footprints straddling it. Dash across it and snap. The treadle sinks, a single drop falls, and the machines wake. Exploration is safe until then. The knot never blocks movement.
- **West beds** around (−6, 0). A long raised seed bed, 3 × 6 m, splits the lane. Duck behind it to break a shot or take the wide outside route to the wet cup. Brush the cup once to mend one missing health pip. Save it for later if full.
- **East wheel** at (6, −1). A solid spool of radius 1.7 m turns slowly in a shallow dish. Its curved edge lets a pursuer slip around faster than at the bed. Footsteps spin loose petals across the dish.
- **Centre** stays open for diagonal runs. Inlaid gutters join both landmarks to the treadle and the loom. Copper shutters in the west, east and north parapets mark entrances. Keep the inner 3 m of each approach free.
- **North loom** at (0, −8). Its last brass fastening hangs out of reach until the room is safe. Then it drops to (0, −5), the practice diagram reappears, and the player gets the last word. Snap it. The water unfurls into rain, gutters fill from north to south, and the cups open into white flowers. Let the player walk in the rain. A tiny replay prompt appears after the first bloom.

### Encounter score

1. Release two Tacks from opposite sides, one second apart. Give the player a chance to line them up.
2. When both fall, open the north shutter for a Reel and send two Tacks around the bed from the west. Teach cover and a cross-lane dash.
3. After the second group falls, bring a Press down the middle with a Reel from the east and two Tacks, one per flank. Stagger arrivals that share a shutter. Leave a breath between groups. On the last kill, dissolve hostile shots, stop the wheel and lower the fastening.

Rattle each incoming shutter and cast its silhouette on the floor for 0.8 s before entry. Delay an occupied spawn. On defeat, spill the tailor's buttons, then offer instant retry from the landing with the practice knot already undone. Enter starts, retries or replays as appropriate. Full replay restores the quiet roof.

## The tailor

A squat figure in a saffron oilskin with a broad porcelain thimble hat. A long black needle rests across one shoulder. Show five big white buttons down the back of the coat, each darkening on a hit. Enlarge them in projection so health reads in motion. No persistent screen HUD. Teach keys on the landing and fade each hint on first use.

| Input | Feel and starting tune |
| --- | --- |
| WASD / arrows | Move at 6 m/s. Reach speed in two ticks and stop on release. Keep the last heading. |
| J · sew | Tap for two quick 2 m sweeps and a lunging thrust. Deal 1 / 1 / 2 damage. Allow a turn on each press, with gentle assistance toward a nearby target in front. |
| K · dash | Travel 5 m in 150 ms, passing through bodies and attacks, stopping at solid scenery. Leave a gold thread between the actual endpoints for 1.5 s. Only the latest thread survives. A bright spool on the hat refills over 0.65 s. |
| L · snap | Instantly consume the thread wherever you now stand. Hit every enemy within 0.55 m of the segment once for 2, interrupt it and cut intersecting shots. Hitting a foe or knot immediately readies dash. A miss spends the thread. |

Let a dash cancel any swing after contact. Buffer the next action for 100 ms. Allow a snap queued during travel to fire on landing. A player can dash through a guard, turn to jab a pursuer, then snap the first line and immediately escape across a second. A fading thread tightens and sheds fibres before expiry. Keep the line visible behind every actor.

A clean hit gets a two-tick pause and a sharp pose change. A multi-snap gets four ticks **total** and a short directional camera kick. Taking damage costs one button and grants 0.8 s of flickering immunity. No contact damage. Tune for a first clear after a few minutes of experimentation.

## Machines that keep the sky closed

| Machine | Tell, threat and answer |
| --- | --- |
| Tack · 2 HP | Two pointed legs fold into a V. A 0.5 s striped lane locks, then it skates 5 m straight and sticks for 0.6 s. Cross its path and snap, or finish it with two taps. |
| Reel · 3 HP | A tall hoop rolls to a clear sightline. Three spokes light over 0.9 s, locking aim on the second. Fires three slow beads in a narrow fan. Solids catch them. Sever the fan or slip inside it. |
| Press · 6 HP | A square walking iron shrugs off frontal needle hits. It lifts one foot over a shrinking 2.5 m ring for 1 s, then stamps once. Dash through it. A snap opens the guard on all sides for 1.4 s, enough for a full combo. |

Every attack deals one damage. Share two attack slots across the pack and separate launches by at least 0.25 s. Others reposition. Keep committed tells fixed on the ground and cancel them visibly on interruption.

## Picture and sound

**A woodcut in afternoon light.** Fixed orthographic camera from the south, 52° down. Fit the whole roof plus a narrow margin on resize. Step silhouettes in chunky facets, keep motion smooth, and use three bands of diffuse light with a warm raking key, cool sky fill and flat contact shadows. Small printed hatch marks live in object space. A single low-resolution colour pass with subtle ordered dithering is enough. Keep the foreground parapet low.

| Ink | Use |
| --- | --- |
| Aubergine `#251E38` and slate `#484467` | Deep cuts, machinery, cloud underside |
| Fired rose `#B66C60` and chalk `#FFEAC3` | Roof tiles, worn rims, porcelain |
| Saffron `#FFB521` and pale gold `#FFF585` | Tailor and continuous friendly thread |
| Vermilion `#FF493E` | Danger, paired with black broken stripes and closing shapes |
| Verdigris `#54CDB5` | The wet cup, then the entire room as water returns |

**Write the machinery into the music.** At 96 BPM in 6/8 (dotted-quarter pulse), the wheel ticks twice per bar. A soft triangle pluck plays D4 on beat one, A4 and E5 as a pair on beat two, then F4 on the next downbeat. Leave the fourth pulse empty. Answer every other phrase with filtered wind. On awakening, bring in a D/A bass and pitched noise drums on the next bar. Add offbeat wooden clicks for the Press. Kill the rhythm on the last defeat. Hold air alone until the final snap, then let the missing pulse ring with a high B over a D minor sixth chord. Rain gradually takes over the metre.

Use Web Audio oscillators, generated noise, short envelopes, filters and delay. Give the Tack a double ratchet, the Reel a rising whistle and the Press a deep intake. A dash pulls silk across a comb. A snap plucks a short bright string with one ascending overtone per victim. Play action cues immediately, duck the score under danger and cap concurrent voices. Unlock audio on the start gesture. M toggles mute. All essential cues have visible equivalents.

## Five parallel builds

`DONE.json` assigns exclusive paths. World publishes `src/shared` and a bootable Vite shell first. Use temporary inert adapters in world so each module can land independently. Only world edits shared types and wiring. Keep tuning local. Each stream exports from its own `index.ts`.

| Stream | Boundary |
| --- | --- |
| World | Owns the fixed clock, IDs, phases, waves and knots. Builds static Three.js geometry with art's material factory. Publishes solid queries from the same bed, wheel and perimeter data. |
| Art | Provides `material(surface)` and `render(roomGroup, frame, events, alpha)`. Owns all animated visuals, including enemy rigs, windups and bloom. Use stable IDs to interpolate. |
| Combat | Samples keys, advances the tailor, moves shots and resolves all damage. Tests snap against active knots and reports hits. Consumes enemy intents in `step(frame, intents, arena, dt)`. Returns updated actors, shots, thread and events to world. Both simulation modules use world's arena queries. |
| Enemies | Supplies spawn stats and `think(frame, arena, dt)` intents. Owns decisions and attack timers. Reads stun and guard results from combat. Picks the next recovery or pursuit state. |
| Audio | Exposes `start()`, `sync(frame, events)`, `mute(on)` and `dispose()`. Schedule music on the audio clock. Never wait on audio to advance play. |

Use these shared shapes as the starting contract. Positions are world metres and durations are seconds.

```ts
type V = Readonly<{ x: number, z: number }>
type Kind = 'tailor' | 'tack' | 'reel' | 'press'
type Phase = 'quiet' | 'fight' | 'release' | 'rain' | 'down'
type Shape =
  | { type: 'line', a: V, b: V, width: number }
  | { type: 'disc', at: V, radius: number }
  | { type: 'fan', at: V, dir: V, spread: number, range: number }
type Intent = { id: number, velocity: V, facing: V,
  attack?: { shape: Shape, remaining: number, fire: boolean } }
type GameEvent =
  | { type: 'dash' | 'snap', a: V, b: V, hits: readonly number[] }
  | { type: 'hit' | 'break' | 'fall' | 'knot' | 'heal' | 'spawn' | 'swing' | 'fire',
      id: number, at: V }
  | { type: 'phase', phase: Phase }
interface Arena {
  sweep(from: V, delta: V, radius: number): V
  clear(a: V, b: V): boolean
}
```

World publishes a read-only `Frame` with tick, phase, wave, actors (ID, kind, pose, position, facing, radius, HP, timers and tells), shots, thread, knot, shutter and cup state. World applies wave spawns and cup healing between combat steps.

On each 60 Hz tick read input and AI, apply movement, resolve player actions before surviving hostile attacks, then update the encounter. Use the same attack shape for telegraph and resolution. A fan spawns beads along its rays. Only the beads hurt. Sweep returns the clipped end position. Queue events across ticks and deliver once to both presentation modules. Pause simulation timers during hit stop while still buffering keys. Pause on focus loss and clear stale input on resume.

### Ship test

Serve the Vite production build from a static subdirectory with relative URLs. Generate meshes, patterns and sounds locally. Instance repeated tiles and flowers, pool trails and shots, cap pixel ratio at 1.5 and avoid dynamic shadow maps. Profile the last wave and rainfall at 1080p on integrated graphics against 16.7 ms per frame. Cut decorative density first.

Verify a keyboard-only run with sound muted, a snap that cancels a stamp, a blocked dash that leaves no thread through stone, simultaneous last kills, defeat and retry, then two full replays without duplicate listeners, voices or growing scene counts. The final shot should make the player want to revisit the cup.
