# Cloudhem

**The rain has been sewn shut.** A boy with a needle-blade and a saffron scarf follows the sound of a single drip to the Catchloft, a ruined sanctuary above a violet sea of clouds. Its keepers are long gone. Their machines still stitch the sky shut.

[Play Cloudhem in your browser](https://jacobragsdale.github.io/cloudhem/) · Single player · Keyboard · WebGL 2

## Explore the Catchloft

Follow the glowing runes across the basalt to the moss-covered shrine and the turning astrolabe. The guardians sleep until you dash through the gold practice knot and snap your thread. From the landing, tap **K** then **L**.

| Action | Controls |
| --- | --- |
| Start, retry or replay at a prompt | Enter, Space or click anywhere |
| Move | WASD or arrow keys |
| Sew | J or Z · tap three times for two sweeps and a thrust |
| Dash | K, X or Space during play |
| Snap | L or C |
| Mute or unmute | M |

Your thread lasts **1.5 seconds**. Walk away and snap it from anywhere to cut flying beads or break a Press’s guard. Catch a machine or knot and you can dash again immediately.

The **five glowing emerald gems** on your cape show your health. Touch the cyan spring chalice west of the shrine to restore one lost gem per run. A retry skips the practice knot.

Survive three waves, then cut the last fastening beneath the sky-loom. Stay a while in the rain to see what blooms.

## Run locally

Use Node.js 26 and pnpm 12.11.2, the version pinned in `package.json`.

```sh
git clone https://github.com/jacobragsdale/cloudhem.git
cd cloudhem
pnpm install --frozen-lockfile
pnpm dev
```

Open the local URL printed by Vite. To check the TypeScript and try the production build, run `pnpm build` followed by `pnpm preview`. The build includes `pnpm typecheck` and writes the static site to `dist/`.

Cloudhem uses Three.js for the sanctuary and Web Audio for the score and sound effects. All geometry, patterns and sounds are generated locally.
