import {
  DASH_COOLDOWN, DT, THREAD_LIFETIME,
  type Arena, type Frame, type GameEvent, type Thread, type V,
} from '../shared'
import { cancel, damage, pose, type Fighter } from './actors'
import { Controls } from './controls'
import { along, countdown, distanceToSegment, dot, length, offset, scale } from './geometry'
import { Needle, openGuard } from './needle'

const SPEED = 6
const ACCELERATION = SPEED / (2 * DT)
const DASH_DISTANCE = 5
const DASH_DURATION = 0.15
const SNAP_REACH = 0.55

function snap(line: Thread, frame: Frame, foes: Fighter[], player: Fighter, events: GameEvent[]) {
  const { a, b } = line
  const hits: number[] = []
  for (const foe of foes) {
    if (!foe.hp || distanceToSegment(foe.pos, a, b) > SNAP_REACH) continue
    hits.push(foe.id)
    cancel(foe, events)
    openGuard(foe, events)
    foe.stun = 0.3
    pose(foe, 'stun')
    damage(foe, 2, events)
  }
  const { knot } = frame
  const tied = knot && distanceToSegment(knot.at, a, b) <= SNAP_REACH
  if (tied) events.push({ type: 'knot', id: knot.id, at: knot.at })
  if (hits.length || tied) player.dashCooldown = 0
  events.push({ type: 'snap', a, b, hits })
  pose(player, 'snap')
  player.poseTime = 0
  return frame.shots.filter(shot => {
    if (distanceToSegment(shot.pos, a, b) > shot.radius) return true
    events.push({ type: 'cut', id: shot.id, at: shot.pos })
    return false
  })
}

function dashEnd(player: Fighter, dir: V, arena: Arena): V {
  const { pos, radius } = player
  const end = arena.sweep(pos, scale(dir, DASH_DISTANCE), radius)
  const travel = offset(pos, end)
  if (Math.abs(travel.x * dir.z - travel.z * dir.x) < 1e-6 &&
      dot(travel, dir) >= 0 && arena.clear(pos, end)) return end

  // A sliding sweep around a corner can leave an obstructed chord. In that
  // case keep only the unobstructed straight part of the original dash.
  let lo = 0
  let hi = DASH_DISTANCE
  for (let i = 0; i < 12; i++) {
    const mid = (lo + hi) / 2
    const clipped = arena.sweep(pos, scale(dir, mid), radius)
    if (length(offset(clipped, along(pos, dir, mid))) < 1e-6 && arena.clear(pos, clipped)) lo = mid
    else hi = mid
  }
  return along(pos, dir, lo)
}

export class Tailor {
  readonly input = new Controls()
  private needle = new Needle()
  private dash: { a: V; b: V; remaining: number } | null = null
  private speed = 0

  clearInput() {
    this.input.clear()
    this.speed = 0
  }

  private launch(player: Fighter, dir: V, arena: Arena, events: GameEvent[]) {
    const a = player.pos
    const b = dashEnd(player, dir, arena)
    const distance = length(offset(a, b))
    if (distance < 0.05) return
    this.dash = { a, b, remaining: distance * DASH_DURATION / DASH_DISTANCE }
    player.facing = dir
    player.dashCooldown = DASH_COOLDOWN
    player.combo = 0
    this.needle = new Needle()
    pose(player, 'dash')
    player.poseTime = 0
    events.push({ type: 'dash', a, b, hits: [] })
  }

  private onFoot(player: Fighter, foes: Fighter[], arena: Arena, dt: number, events: GameEvent[], snapping: boolean) {
    const dir = this.input.direction()
    this.speed = dir ? Math.min(SPEED, this.speed + ACCELERATION * dt) : 0
    this.needle.advance(player, dt)
    const recovering = !this.needle.ready && this.needle.canCancel
    this.needle.strike(player, foes, arena, dt, events)
    const dash = !snapping && !player.dashCooldown && this.needle.canCancel && this.input.take('dash')
    if (dash) this.launch(player, dash.direction ?? dir ?? player.facing, arena, events)
    if (this.dash) return

    const sew = !snapping && this.needle.ready && this.input.take('sew')
    if (sew) {
      this.needle.start(player, sew.direction ?? dir ?? player.facing, foes, arena, events)
      this.needle.strike(player, foes, arena, dt, events)
      return
    }
    // Release the feet before the needle recovers, keeping the swing's heading.
    if (dir && (this.needle.ready || recovering)) {
      const speed = recovering ? this.speed * 0.6 : this.speed
      player.pos = arena.sweep(player.pos, scale(dir, speed * dt), player.radius)
    }
    if (!this.needle.ready) return
    if (dir) player.facing = dir
    if (player.pose !== 'snap' || player.poseTime >= 0.13) pose(player, dir ? 'move' : 'idle')
  }

  step(player: Fighter, foes: Fighter[], frame: Frame, arena: Arena, dt: number, events: GameEvent[]) {
    let shots = frame.shots
    let thread = frame.thread
    // When snap and escape arrive together, spend the existing line first.
    if (!this.dash) this.onFoot(player, foes, arena, dt, events, !!thread && this.input.has('snap'))

    // The landing tick is protected too, even when a snap replaces the pose.
    const dodging = !!this.dash
    if (this.dash) {
      const { a, b, remaining } = this.dash
      const left = countdown(remaining, dt)
      player.pos = left ? along(player.pos, offset(player.pos, b), dt / remaining) : b
      thread = { a, b: player.pos, remaining: THREAD_LIFETIME }
      if (left) this.dash.remaining = left
      else this.dash = null
    }
    if (!this.dash && thread && this.input.take('snap')) {
      shots = snap(thread, frame, foes, player, events)
      thread = null
      player.combo = 0
      this.needle = new Needle()
    } else if (!dodging && thread) {
      const remaining = countdown(thread.remaining, dt)
      thread = remaining ? { ...thread, remaining } : null
    }
    this.input.advance(dt, !!this.dash)
    return { shots, thread, dodging }
  }
}
