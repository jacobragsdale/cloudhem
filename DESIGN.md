# Cloudhem

**The rain has been sewn shut.** A boy follows the sound of a single drip to a sanctuary above the clouds. Its keepers have been gone for centuries. Their machines still mend the sky every time it tears.

A single-player browser adventure in one continuous shot. Give the player a quiet minute to explore, a short fight worth replaying and the pleasure of seeing the whole place change underfoot. The image to build toward is a gold line through three charging constructs on midnight stone. One flick of the boy's wrist, a moment of silence, then all three come apart along the same diagonal.

## A sanctuary after the fall

Lead with the curiosity of an overgrown ancient temple in *The Legend of Zelda*. Draw on *Hyper Light Drifter* for the shock of neon against darkness. The cyberpunk feeling comes from a ruined civilization whose buried circuits still work. Leave city streets, signage, industrial grime and tactical screens out of the scene.

The builders carved **a drop suspended inside a broken ring** into everything that once carried water. Two gold arcs open at the top and bottom around a long cyan diamond. Carve it into a dry chalice, turn it on its side in the astrolabe and build it at monumental scale around the storm. The boy wears the same broken ring at his shoulder. At the last snap the arcs part and, for the first time, the drop falls all the way through.

Keep the fixed orthographic camera south of the terrace, 52° down. Fit the whole room, raised loom and a narrow margin on resize. Separate three depths at a glance. Frame the near edge with crisp hanging roots, light the walkable plane with a cool raking moon and sink distant spires and broken aqueducts into violet cloud. Use chunky facets, three broad light bands, flat contact shadows and smooth motion. Let chipped edges catch light. Keep the middle of each slab quiet enough to read a thin line at speed.

### Light and materials

[Shared constants](src/shared/constants.ts) own sRGB colours and all 22 material IDs. World requests a `Surface` through `material(surface)`. Art looks up `PALETTE[SURFACES[surface]]` for its base and controls emission, shading and animation. Use the same palette for moving parts. A lit groove has a sharp core and a little spill on its nearest bevel. Leave most of the frame dark enough to see where the light comes from.

| Surface IDs | Material and use |
| --- | --- |
| `tile`, `wood` | Basalt #262F4B slabs and structural beams. Only `tile` takes the wet floor treatment. |
| `grout`, `ink`, `shadow` | Obsidian #080B1B joints, silhouette cuts and contact shadows. |
| `clay`, `iron`, `rim` | Slate #505C80 carved bowls and chassis with moonstone #8C9EC3 worn lips. |
| `soil`, `root`, `gutter`, `leaf` | Aubergine #19152F recesses, roots and channel beds. Moss #246859 grows in the cracks. |
| `brass`, `copper` | Dull bronze #C48949 fittings and fired rose #A46158 oxidized bands. Keep both matte. |
| `storm`, `cloud` | Storm #302354 overhead, mist #665994 on the cloud banks far below. |
| `porcelain` | Electric violet #A075FF glazed runes, conduit inlays and sky stitches. Use sparingly on powered details. |
| `water`, `flower` | Cyan #44EAFF spring and moving water. Verdigris #27F5B0 for living emerald light, petals and vitality gems. |
| `coat`, `thread` | Cobalt #3854BA cloth, saffron #FFAD32 scarf and trim, pale gold #FFF180 continuous thread. Chalk #E6F6FF for glints and lettering. |
| `danger` | Crimson coral #FF3468 warning paths. Hot magenta #FF46B9 concentrates at the firing edge and hostile cores. |

During combat the boy, the gold thread and imminent threats take precedence over the scenery. Reserve long unbroken bright lines for the thread. Keep violet conduits dim and intermittent. Give threats black gaps, closing shapes and motion so their timing survives loss of colour. Save broad areas of luminous teal for the rain.

## The Catchloft

The temple terrace is still **26 × 18 m** centred at the origin. Use metres on XZ, +Y up, +X east, north at −Z. Preserve the 2.5 m corner cuts, low perimeter lip and single walkable plane. Bed, wheel and perimeter remain the only collision bounds. Fractures lie flush. Put collapsed spans and deep fissures beyond the lip. Keep the inner 3 m of each entrance clear.

| Landmark (x, z) | Construction and play |
| --- | --- |
| South landing (0, 7) | Face north toward the gold practice knot at (0, 5). A looping floor carving shows two footprints straddling it. Dash across and snap. The treadle sinks, one drop falls and the guardians wake. Exploration is safe until then. Neither knot blocks movement. |
| West bed (−6, 0) | A sunken planter-shrine with a raised, moss-covered stone enclosure. Its solid 3 × 6 m outline still splits the lane and catches shots. Leave the wide outside route open. |
| Healing cup (−10.5, 1.6) | The only live spring. A levitating cyan drop and ripples mark the wet chalice. Brush it once to restore one missing gem. Stay lit at full HP, go dark on use. Keep the 0.38 m cup radius. |
| East wheel (6, −1) | A solid 1.7 m radius astrolabe turning slowly in a shallow dish. Nest toothed rings around a hollow star chart. Leave its curved pursuit route intact. Loose petals skim the dish. |
| Centre and shutters | Keep diagonal runs open. Recess branching conduits from loom to bed and wheel, then south to the treadle and drain. Bronze seals mark the west (−12, 0), east (12, 0) and north (0, −8) entrances. |
| North loom (0, −8) | Frame the north opening with a towering split monolith. Violet stitches pull a sagging black storm canopy tight. Keep the fastening high until release, then lower it to (0, −5) over 0.48 s. Repeat the footprint lesson. The player decides when to snap. |

Retain all **221 offering cups** at their existing anchors, including 40 on the shrine, 180 around the perimeter and the spring. Rows of hand-carved basins with chipped rims make the scale of the drought visible. Even the spent spring flowers when the rain comes.

### Encounter score

Keep the existing shutter warning offsets in seconds from each group's start. Leave 1.2 s between groups. Each shutter rattles and casts the incoming silhouette for 0.8 s before entry. Hold an occupied spawn until clear.

| Wave | Warning sequence | Opportunity |
| --- | --- | --- |
| 1 | West Tack at 0, east Tack at 1 | Line them up. |
| 2 | North Reel at 0, west Tacks at 0.4 and 1.6 | Use the bed for cover and dash across the lane. |
| 3 | North Press at 0, east Reel at 0.3, west Tack at 0.7, east Tack at 1.6 | Break the guard while cutting the fan. |

On the last kill, dissolve hostile shots, stop the astrolabe and lower the fastening. After the final snap let the player walk in the rain. Offer replay after 2 s, as the first flowers open. On defeat scatter the gems for 0.65 s, then offer retry from the landing with the practice knot already undone. Replay restores the quiet sanctuary.

## The boy with the needle

Give the wanderer a windblown forelock, bare face, narrow shoulders, a belted cobalt tunic and boots big enough to see his weight shift. Three dark swept locks catch a violet rim. A short split cape carries a brilliant amber hem. One long saffron scarf tail streams off his left shoulder, opposite the fine gold needle-blade at his right. Its open eye leaves a sliver of sky inside the light. Let him lean into a run, plant a foot to turn and glance up at the loom when still. The scarf finishes each turn a beat after he does.

Set **five luminous emerald gems** down the centre of the cape in separate dark sockets. Enlarge and angle the row in projection so all five remain countable at every heading, even mid-swing. Each hit dims one socket. A heal rekindles it. On defeat all five stones scatter across the slab. Keep the round amber dash clasp off to one side so it can never read as a sixth gem. The player retains the internal kind `tailor`, 0.4 m radius and 5 HP.

| Input | Behaviour |
| --- | --- |
| WASD / arrows | Move at 6 m/s. Reach speed in two ticks, stop on release and keep the last heading. |
| J / Z · Sew | Tap for two quick 2 m sweeps and a lunging thrust. Deal 1 / 1 / 2 damage. Allow a turn on each press with gentle assistance toward a nearby target in front. |
| K / X / Space · Dash | Travel 5 m in 150 ms through bodies and attacks, stopping at solid scenery. Keep only the newest thread between actual endpoints for 1.5 s. The shoulder clasp refills over 0.65 s. |
| L / C · Snap | Consume the thread instantly from anywhere. Hit each enemy within 0.55 m of the segment once for 2, interrupt it and cut intersecting shots. Catching a foe or knot immediately readies dash. A miss spends the thread. |
| Enter / Space / click | Start, retry or replay at the corresponding prompt. Space during play dashes. |
| M | Toggle mute. |

Dash can cancel any swing after contact. Buffer the next action for 100 ms and let a snap queued during travel fire on landing. Dash through a guard, turn to jab a pursuer, then snap the first line and immediately escape across a second. A clean hit gets two ticks of hit stop and a sharp pose change. A multi-snap gets four ticks **total** and a short directional camera kick. Taking damage grants 0.8 s of flickering immunity. No contact damage.

## Guardians of the seam

Haunted constructs of obsidian and slate hold themselves together around floating violet runes. Light turns crimson at windup and burns hot magenta at launch. Give each a distinct silhouette and a mechanical failure the player can see when a snap interrupts it.

| Construct | Tell, threat and answer |
| --- | --- |
| Tack · 2 HP | Twin pointed legs hinge into a V around a single eye. A striped lane locks for 0.5 s, then it skates up to 5 m straight and sticks for 0.6 s. Cross and snap or finish with two taps. |
| Reel · 3 HP | A tall broken halo rolls to a clear sightline. Three spokes ignite over 0.9 s, locking aim on the second. Three slow beads fly in a narrow fan. Only the beads hurt. Solids catch them. Sever the fan or slip inside it. |
| Press · 6 HP | A walking square altar deflects frontal needle hits. One stone foot rises for 1 s. A timing ring contracts inside a fixed 2.5 m radius impact disc, then it stamps once. Dash through. A snap splits the guard on all sides for 1.4 s, enough for a full combo. |

Every attack deals one damage. Share two attack slots across the pack and separate launches by at least 0.25 s. Others reposition. Draw the exact combat shape, including clipped fan rays. Keep committed tells fixed on the ground. On cancellation break the rune and extinguish the warning immediately.

### From dash to downpour

- **Dash.** Stretch a translucent cobalt afterimage into cyan shards that quickly evaporate. Leave a taut gold filament with a hairline white core, two bright pins and a narrow amber halo. Keep it legible behind every actor. Tighten and shed fibres just before expiry.
- **Snap.** Race a flare down the actual segment during impact. Slice each caught chassis along that diagonal. Let fragments go dark as they separate and cut beads collapse into sparks. Confine the flash to the line so other warnings stay readable.
- **Rain.** Unlace the canopy stitch by stitch. Send cyan light north to south through the gutters, reflect it in broken patches on wet basalt and let the first drops strike hard enough to throw little rings. As the wave reaches the chalices, unfurl translucent spirit-flowers with emerald petals and gold hearts. Keep the gaps between them midnight blue. Let the glow outlast the music.

### Interface

Keep “The rain has been sewn shut.” beneath a carved serif Cloudhem wordmark. Let the broken ring frame the title and leave the boy visible below. Set chalk lettering on obsidian, with pale gold keycaps and cyan focus edges. Use the colour variables in [the base stylesheet](src/style.css). Show the landing hints and fade each on first use. Keep the knot lesson short and the retry and replay prompts small. No persistent HUD. Every essential sound has a visible counterpart.

## The sound of a missing beat

Keep the adaptive Web Audio score in **6/8 at 96 BPM** on the dotted quarter. The astrolabe ticks twice per bar. Make the sanctuary sound cavernous with warm, slightly detuned retro-synth pads, crystalline plucks and a short filtered echo that answers from across the abyss.

| Phase | Arrangement |
| --- | --- |
| Quiet | A glass pluck sounds D4 on pulse one, A4 and E5 as a pair on two, F4 on the next downbeat. Leave pulse four empty. Let wind sing through the aqueducts every other phrase. |
| Fight | On the next bar bring in a dark D/A synth bass, a short pitching kick and pitched noise drums. Add hollow offbeat stone clicks while the Press lives. Keep the pluck audible through the low end. |
| Release | Cut rhythm and harmony on the last defeat. Leave air humming through the exposed loom for as long as the player waits. |
| Rain | Let the snap supply the missing pulse with a high B above a slowly opening D minor sixth chord. Spread glass harmonics outwards with the flowers. Let eighth notes dissolve into irregular drops over low gutter wash and distant spray. |
| Down | Cut the beat. Let five small glass impacts tumble in pitch, then leave room for an immediate retry. |

Give the Tack a double ratchet, the Reel a rising whistle and the Press a deep intake. Dash draws silk across a resonator. Snap plucks a brilliant short string with one ascending overtone per victim. Use oscillators, generated noise, envelopes, filters and delay. Schedule music on the audio clock, play action cues immediately, duck the score under danger and cap concurrent voices. Unlock on the start gesture. Respect mute, focus loss and reset.

## Parallel handoff

Use the live [shared model](src/shared/model.ts) and [module interfaces](src/shared/modules.ts). Keep factories, IDs, event shapes and gameplay tuning intact. Each specialist edits only their own directory.

| Owner | Boundary |
| --- | --- |
| World | Static terrace, distant ruins, loom and shutter architecture, phase visibility and overlay. Preserve arena queries, IDs, waves, knots and healing. Publish the same `RoomGroup.wheel` pivot, `cups` rim points and ordered `gutters` paths in world space. Dispose geometry. |
| Art | Shared materials, lighting, sky, camera, rigs, tells, effects and animation. Rotate the supplied wheel pivot, animate the fastening, flow along supplied paths and bloom at supplied rims. Interpolate by stable ID and dispose shared materials. |
| Audio | Adaptive score, ambience, warnings, action sounds and audio lifecycle. Use existing frames and events. Never wait on sound to advance play. |

Main owns the 60 Hz clock, focus, key forwarding and event delivery. Enemies supplies intents and attack timing. Combat resolves movement and player actions before surviving hostile attacks. World applies encounter changes and publishes immutable frames. Deliver queued edges once to Art and Audio. Buffer input through hit stop while simulation timers pause. Clear stale input on focus loss and reset per-run caches on retry and replay.

### Ship test

Serve the Vite production build from a static subdirectory with relative URLs. Generate meshes, patterns and sounds locally. Instance repeated tiles and flowers, pool trails and shots, cap pixel ratio at 1.5 and avoid dynamic shadow maps. Profile the last wave and rainfall at 1080p on integrated graphics against 16.7 ms per frame. Cut decorative density first.

Verify a keyboard-only run with sound muted, a snap that cancels a stamp, a blocked dash that leaves no thread through stone, simultaneous last kills, defeat and retry, then two full replays without duplicate listeners, voices or growing scene counts. In a desaturated last-wave frame, count the gems and trace both the thread and a committed attack. In the final shot, make the player want to revisit the spring.
