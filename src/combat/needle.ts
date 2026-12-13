import { DT, type Arena, type GameEvent, type V } from '../shared'
import { cancel, damage, pose, type Fighter } from './actors'
import { along, countdown, distanceToSegment, dot, length, offset, scale, unit } from './geometry'

const REACH = 2
const LUNGE = 0.85
const THRUST_STARTUP = 5 * DT
// Contact on tick three leaves six ticks to buffer the next tap, including
// a press made during the hit pause.
const SWEEP_INTERVAL = 8 * DT
const SWEEP_COS = Math.cos(70 * Math.PI / 180)

export function openGuard(foe: Fighter, events: GameEvent[]) {
  if (foe.kind !== 'press') return
  cancel(foe, events)
  if (!foe.guardBreak) events.push({ type: 'break', id: foe.id, at: foe.pos, kind: foe.kind })
  foe.guardBreak = 1.4
}

function assist(from: V, dir: V, foes: Fighter[], arena: Arena): V {
  let best = dir
  let score = 0
  for (const foe of foes) {
    const delta = offset(from, foe.pos)
    const distance = length(delta)
    if (!foe.hp || distance > REACH + LUNGE + foe.radius) continue
    const toward = unit(delta)
    const alignment = dot(dir, toward)
    const priority = alignment - distance * 0.12
    if (alignment > 0.6 && priority > score && arena.clear(from, foe.pos)) {
      best = toward
      score = priority
    }
  }
  return unit(along(dir, best, 0.3))
}

export class Needle {
  private chain = 0
  private recovery = 0
  private windup = 0
  private origin: V = { x: 0, z: 0 }

  get ready() { return !this.recovery }
  get canCancel() { return !this.windup }

  advance(player: Fighter, dt: number) {
    this.chain = countdown(this.chain, dt)
    this.recovery = countdown(this.recovery, dt)
    if (!this.chain) player.combo = 0
  }

  start(player: Fighter, dir: V, foes: Fighter[], arena: Arena, events: GameEvent[]) {
    const combo = player.combo === 1 ? 2 : player.combo === 2 ? 3 : 1
    player.combo = combo
    player.facing = assist(player.pos, dir, foes, arena)
    this.origin = player.pos
    this.chain = 0.5
    this.windup = combo === 3 ? THRUST_STARTUP : 0.05
    this.recovery = combo === 3 ? 0.3 : SWEEP_INTERVAL
    pose(player, combo === 3 ? 'thrust' : 'swing')
    player.poseTime = 0
    events.push({ type: 'swing', id: player.id, at: player.pos, combo })
  }

  // The thrust tests the entire path from takeoff so it can't step past
  // a close target. All contacts happen once, on the last startup tick.
  strike(player: Fighter, foes: Fighter[], arena: Arena, dt: number, events: GameEvent[]) {
    if (!this.windup) return
    const thrust = player.combo === 3
    const { facing } = player
    if (thrust) {
      const travel = LUNGE * Math.min(dt, this.windup) / THRUST_STARTUP
      player.pos = arena.sweep(player.pos, scale(facing, travel), player.radius)
    }
    this.windup = countdown(this.windup, dt)
    if (this.windup) return

    const tip = along(player.pos, facing, REACH)
    for (const foe of foes) {
      if (!foe.hp) continue
      const delta = offset(this.origin, foe.pos)
      const distance = length(delta)
      const inReach = thrust
        ? distanceToSegment(foe.pos, this.origin, tip) <= foe.radius + 0.22
        : distance <= REACH + foe.radius && dot(delta, facing) >= distance * SWEEP_COS
      if (!inReach || !arena.clear(this.origin, foe.pos)) continue
      if (foe.kind === 'press' && !foe.guardBreak) {
        if (dot(foe.facing, unit(delta)) < -0.5) {
          const at = along(foe.pos, unit(delta), -foe.radius)
          events.push({ type: 'block', id: foe.id, kind: foe.kind, at })
          continue
        }
        openGuard(foe, events)
      }
      damage(foe, thrust ? 2 : 1, events)
    }
  }
}
