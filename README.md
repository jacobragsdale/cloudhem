# Cloudhem

**The rain has been sewn shut.** A little tailor in a thimble hat has climbed to the Catchloft, a rooftop nursery above the clouds. Draw a gold thread through the machines guarding the loom, snap it tight, and see what grows.

[Play Cloudhem in your browser](https://jacobragsdale.github.io/cloudhem/) · Single player · Keyboard · WebGL 2

## On the roof

Take a look around. The machines sleep until you dash through the brass knot and snap your thread. From the starting position, tap **K** then **L**.

| Action | Controls |
| --- | --- |
| Start, retry or replay at a prompt | Enter, Space or click anywhere |
| Move | WASD or arrow keys |
| Sew | J or Z · tap three times for two sweeps and a thrust |
| Dash | K, X or Space during play |
| Snap | L or C |
| Mute or unmute | M |

Your thread lasts **1.5 seconds**. Walk away and snap it from anywhere to cut flying beads or break a Press’s guard. Catch a machine or knot and you can dash again immediately.

The five white buttons on your coat are your health. The wet cup west of the seed bed can mend one lost button per run. A retry skips the practice knot.

## Run locally

Use Node.js 26 and pnpm 12.11.2, the version pinned in `package.json`.

```sh
git clone https://github.com/jacobragsdale/cloudhem.git
cd cloudhem
pnpm install --frozen-lockfile
pnpm dev
```

Open the local URL printed by Vite. To check the TypeScript and try the production build, run `pnpm build` followed by `pnpm preview`. The build includes `pnpm typecheck` and writes the static site to `dist/`.

Cloudhem uses Three.js for the rooftop and Web Audio for the score and sound effects. All geometry, patterns and sounds are generated locally.
