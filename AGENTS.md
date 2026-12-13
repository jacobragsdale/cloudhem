# Cloudhem

Read `DESIGN.md` and `src/shared/` before editing. Work in your assigned worktree.
Replace your stub and add files only under your own directory.

- `src/world/` owns static geometry, arena queries, IDs, phases, waves, knots, cup and overlay.
- `src/art/` owns materials, rendering, camera, animation, tells and visual effects.
- `src/combat/` owns gameplay keys, movement, player actions, shots, damage and hit stop.
- `src/enemies/` owns spawn stats, steering, slots, tells and attack decisions.
- `src/audio/` owns Web Audio, score, ambience, sound effects and mute behavior.

Keep your named factory export and signature in `index.ts`. Import contracts from `../shared`.
Avoid sibling imports. Coordinate contract changes with the integrator who owns shared files,
`src/main.ts`, HTML, base CSS, dependencies and deployment during parallel work.
Main handles Enter, M, focus, key forwarding, the fixed clock and event delivery.
Combat receives key edges even during hit stop. Keep tuning local and frames immutable.
Use metres on XZ, seconds and stable IDs. Reset per-run caches on reset, including replay.
Generate assets locally. Dispose resources and avoid duplicate listeners on reload.

Run `pnpm install --frozen-lockfile` once per worktree and `pnpm dev` for local testing.
Inspect a detached snapshot via `window.__CLOUDHEM__.snapshot()` in the browser.
Run `pnpm typecheck` and `pnpm build` before handing off. Stop any servers you started.
