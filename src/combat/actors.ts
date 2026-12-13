import type { Actor, GameEvent, Pose } from '../shared'
import { countdown } from './geometry'

// Only the shallow copy made for this step is writable. Positions and tells
// stay immutable so an event can safely retain its endpoint across ticks.
export type Fighter = { -readonly [K in keyof Actor]: Actor[K] }

export function tickActor(actor: Actor, dt: number): Fighter {
  return {
    ...actor,
    poseTime: actor.poseTime + dt,
    stun: countdown(actor.stun, dt),
    guardBreak: countdown(actor.guardBreak, dt),
    invulnerable: countdown(actor.invulnerable, dt),
    dashCooldown: countdown(actor.dashCooldown, dt),
  }
}

export function pose(actor: Fighter, value: Pose) {
  if (actor.pose !== value) {
    actor.pose = value
    actor.poseTime = 0
  }
}

export function cancel(foe: Fighter, events: GameEvent[]) {
  if (!foe.tell) return
  events.push({ type: 'cancel', id: foe.id, kind: foe.kind, at: foe.pos })
  foe.tell = null
}

export function damage(actor: Fighter, amount: number, events: GameEvent[]) {
  const { id, pos: at, kind } = actor
  actor.hp = Math.max(0, actor.hp - amount)
  events.push({ type: 'hit', id, at, kind })
  if (!actor.hp) {
    cancel(actor, events)
    pose(actor, 'fall')
    events.push({ type: 'fall', id, at, kind })
  }
}
