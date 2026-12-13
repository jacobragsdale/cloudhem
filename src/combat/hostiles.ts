import type { Arena, GameEvent, Intent, Shape, Shot } from '../shared'
import { cancel, damage, pose, type Fighter } from './actors'
import { along, countdown, distanceToSegment, length, offset, scale } from './geometry'

const BEAD_SPEED = 4.5
const BEAD_RADIUS = 0.16

export function moveEnemy(foe: Fighter, intent: Intent | undefined, arena: Arena, dt: number, events: GameEvent[]) {
  if (foe.kind === 'tailor') return
  if (foe.stun || !intent) {
    cancel(foe, events)
    pose(foe, foe.stun ? 'stun' : 'idle')
    return
  }

  foe.pos = arena.sweep(foe.pos, scale(intent.velocity, dt), foe.radius)
  foe.facing = intent.facing
  pose(foe, intent.pose)
  if (!intent.attack) {
    cancel(foe, events)
    return
  }
  const { shape, duration, remaining, fire } = intent.attack
  if (!foe.tell && !fire) events.push({ type: 'windup', id: foe.id, kind: foe.kind, at: foe.pos, shape })
  // Carry even a launching tell until the tailor has had a chance to cancel it.
  foe.tell = { shape, duration, remaining }
}

function hurt(player: Fighter, events: GameEvent[]) {
  if (!player.hp || player.invulnerable) return
  damage(player, 1, events)
  player.invulnerable = 0.8
}

function launchFan(shape: Extract<Shape, { type: 'fan' }>, owner: number, shots: Shot[], nextId: () => number) {
  const { at, dir, spread, range } = shape
  const centre = Math.atan2(dir.z, dir.x)
  for (const angle of [centre - spread / 2, centre, centre + spread / 2]) {
    shots.push({
      id: nextId(), owner, pos: at, radius: BEAD_RADIUS, remaining: range / BEAD_SPEED,
      velocity: scale({ x: Math.cos(angle), z: Math.sin(angle) }, BEAD_SPEED),
    })
  }
}

export function fire(foe: Fighter, player: Fighter, dodging: boolean, shots: Shot[], nextId: () => number, events: GameEvent[]) {
  if (!foe.hp || foe.stun || !foe.tell || foe.kind === 'tailor') return
  const { shape } = foe.tell
  foe.tell = null
  events.push({ type: 'fire', id: foe.id, kind: foe.kind, at: foe.pos, shape })
  if (shape.type === 'fan') {
    launchFan(shape, foe.id, shots, nextId)
    return
  }
  if (dodging) return
  const overlaps = shape.type === 'line'
    ? distanceToSegment(player.pos, shape.a, shape.b) <= shape.width / 2 + player.radius
    : length(offset(shape.at, player.pos)) <= shape.radius + player.radius
  if (overlaps) hurt(player, events)
}

export function moveShots(shots: readonly Shot[], player: Fighter, dodging: boolean, arena: Arena, dt: number, events: GameEvent[]) {
  const live: Shot[] = []
  for (const shot of shots) {
    if (shot.remaining <= 0) continue
    const { pos, velocity, radius } = shot
    const travel = Math.min(dt, shot.remaining)
    const target = along(pos, velocity, travel)
    const end = arena.sweep(pos, scale(velocity, travel), radius)
    if (!arena.clear(pos, target) || length(offset(end, target)) > 1e-6) continue
    if (!dodging && distanceToSegment(player.pos, pos, end) <= radius + player.radius) {
      hurt(player, events)
      continue
    }
    const remaining = countdown(shot.remaining, dt)
    if (remaining) live.push({ ...shot, pos: end, remaining })
  }
  return live
}
