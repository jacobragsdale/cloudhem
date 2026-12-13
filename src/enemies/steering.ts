import { BEAD_RADIUS, BED, WHEEL, type Actor, type Arena, type EnemyKind, type V } from '../shared'

export type Foe = Actor & { kind: EnemyKind }

const motion = {
  tack:  { speed: 4.1, spacing: 2.25, orbit: 1.85, response: 16 },
  reel:  { speed: 2.85, spacing: 6.7, orbit: 1.65, response: 9 },
  press: { speed: 1.95, spacing: 1.55, orbit: 0, response: 9 },
}

export const still = { x: 0, z: 0 }
const add = (a: V, b: V): V => ({ x: a.x + b.x, z: a.z + b.z })
export const delta = (a: V, b: V): V => ({ x: b.x - a.x, z: b.z - a.z })
export const scale = (v: V, k: number): V => ({ x: v.x * k, z: v.z * k })
export const length = (v: V) => Math.hypot(v.x, v.z)

export function unit(v: V, fallback: V): V {
  const d = length(v)
  return d > 1e-6 ? scale(v, 1 / d) : fallback
}

// Some sweeps slide along a wall. Only accept a straight, unobstructed run.
export function traversable(arena: Arena, from: V, to: V, radius: number) {
  return arena.clear(from, to)
    && length(delta(arena.cast(from, delta(from, to), radius), to)) < 0.001
}

// Visibility graph for the two landmarks. Leave room for steering on corners
// and for the chord between adjacent waypoints on the wheel.
function makeGraph(arena: Arena, radius: number) {
  const nodes: V[] = []
  const margin = radius + 0.32
  for (const x of [-1, 0, 1]) {
    for (const z of [-1, 0, 1]) {
      if (!x && !z) continue
      nodes.push(add(BED.at, { x: x * (BED.width / 2 + margin), z: z * (BED.depth / 2 + margin) }))
    }
  }
  for (let i = 0; i < 12; i++) {
    const angle = i * Math.PI / 6
    nodes.push(add(WHEEL.at, scale({ x: Math.cos(angle), z: Math.sin(angle) }, WHEEL.radius + margin)))
  }

  const edges = nodes.map(a => nodes.map(b =>
    traversable(arena, a, b, radius) ? length(delta(a, b)) : Infinity,
  ))
  // Precompute all pairs once per footprint. Each decision then only needs
  // sight and clearance checks from the two moving endpoints.
  for (let k = 0; k < nodes.length; k++) {
    for (const row of edges) {
      for (let j = 0; j < nodes.length; j++) {
        row[j] = Math.min(row[j]!, row[k]! + edges[k]![j]!)
      }
    }
  }
  return { nodes, edges }
}

// The tailor fits closer to scenery than a Press. We only need to approach
// within striking distance. A Tack still needs a full-width skating lane.
function approachClear(arena: Arena, from: V, target: V, radius: number) {
  const v = delta(from, target)
  const d = length(v)
  return arena.clear(from, target)
    && (d <= radius || traversable(arena, from, add(from, scale(v, 1 - radius / d)), radius))
}

export function createNavigator() {
  const graphs = new Map<number, ReturnType<typeof makeGraph>>()

  function waypoint(arena: Arena, actor: Actor, target: V): V | null {
    const { pos, radius } = actor
    if (actor.kind === 'reel' && length(delta(pos, target)) <= motion.reel.spacing && traversable(arena, pos, target, BEAD_RADIUS)) return null
    if (approachClear(arena, pos, target, radius)) return null
    let graph = graphs.get(radius)
    if (!graph) {
      graph = makeGraph(arena, radius)
      graphs.set(radius, graph)
    }
    const { nodes, edges } = graph
    const exits = nodes.map(p => approachClear(arena, p, target, radius) ? length(delta(p, target)) : Infinity)
    let best = Infinity
    let next: V | null = null
    for (const [i, p] of nodes.entries()) {
      const entry = length(delta(pos, p))
      if (entry < 0.12 || !traversable(arena, pos, p, radius)) continue
      const row = edges[i]!
      for (let j = 0; j < exits.length; j++) {
        const cost = entry + row[j]! + exits[j]!
        if (cost < best) {
          best = cost
          next = p
        }
      }
    }
    return next
  }

  return { waypoint, reset: () => graphs.clear() }
}

function separation(actor: Actor, pack: readonly Actor[]): V {
  let push = still
  for (const other of pack) {
    if (other.id === actor.id) continue
    const away = delta(other.pos, actor.pos)
    const gap = actor.radius + other.radius + 0.32 - length(away)
    if (gap > 0) {
      const side = actor.id < other.id ? -1 : 1
      push = add(push, scale(unit(away, { x: side, z: 0 }), gap * 4))
    }
  }
  return push
}

export function steer(
  actor: Foe, pack: readonly Actor[], target: V, waypoint: V | null,
  previous: V, arena: Arena, dt: number,
): V {
  const { kind, pos, radius } = actor
  const { speed, spacing, orbit, response } = motion[kind]
  const to = delta(pos, waypoint ?? target)
  const forward = unit(to, actor.facing)
  let desired = scale(forward, speed)
  if (!waypoint) {
    const d = length(to)
    const radial = Math.max(-speed, Math.min(speed, (d - spacing) * 2.3))
    const side = actor.id % 2 ? 1 : -1
    const lateral = scale({ x: -forward.z, z: forward.x }, orbit * side)
    desired = add(scale(forward, radial), lateral)
    // Avoid leaning into a wall when a straight approach is open.
    const ahead = add(pos, scale(desired, 0.24))
    if (arena.clear(pos, target)
      && (!traversable(arena, pos, ahead, radius) || (kind === 'reel' && !traversable(arena, ahead, target, BEAD_RADIUS)))) {
      desired = scale(forward, radial)
    }
  }
  desired = add(desired, separation(actor, pack))
  if (length(desired) > speed) desired = scale(unit(desired, forward), speed)
  // Separation can push a follower against the inside of a bend. In that
  // case favour progress around the corner over holding the usual gap.
  if (waypoint && !traversable(arena, pos, add(pos, scale(desired, 0.15)), radius)) {
    desired = scale(forward, speed)
  }
  // Keep a pursuing machine from disappearing behind a stationary attacker.
  // Try both shoulders so a Tack can pass a Reel on the free side of the wheel.
  for (const other of pack) {
    if (other.id === actor.id || (!other.tell && other.pose !== 'recover')) continue
    const gap = radius + other.radius + 0.3
    const toOther = delta(pos, other.pos)
    const ahead = toOther.x * forward.x + toOther.z * forward.z
    const side = { x: -forward.z, z: forward.x }
    const across = side.x * toOther.x + side.z * toOther.z
    if (ahead <= 0 || ahead > gap * 1.8 || Math.abs(across) >= gap) continue
    const near = across > 0 ? -gap : gap
    for (const offset of [near, -near]) {
      const via = add(other.pos, scale(side, offset))
      if (!traversable(arena, pos, via, radius)) continue
      desired = scale(unit(delta(pos, via), forward), speed)
      break
    }
  }
  const velocity = add(previous, scale(delta(previous, desired), 1 - Math.exp(-response * dt)))
  const step = scale(velocity, dt)
  const move = (v: V) => delta(pos, arena.sweep(pos, v, radius))
  let travel = move(step)
  // A clipping sweep may stop both axes at a parapet. Preserve movement
  // along the free axis so a pack can spread even when pressed against it.
  if (length(travel) < 0.5 * length(step)) {
    const x = move({ x: step.x, z: 0 })
    const z = move({ x: 0, z: step.z })
    if (length(x) > length(travel)) travel = x
    if (length(z) > length(travel)) travel = z
  }
  return scale(travel, 1 / dt)
}
