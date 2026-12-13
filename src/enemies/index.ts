import { BEAD_RADIUS, makeActor, type Arena, type EnemiesModule, type Intent, type Shape, type V } from '../shared'
import { createNavigator, delta, length, scale, steer, still, traversable, unit, type Foe } from './steering'

const stats = {
  tack:  { hp: 2, radius: 0.41, reach: 3.85, windup: 0.5, recovery: 0.6 },
  reel:  { hp: 3, radius: 0.55, reach: 8.75, windup: 0.9, recovery: 0.75 },
  press: { hp: 6, radius: 0.83, reach: 2.15, windup: 1.0, recovery: 0.9 },
}
const stagger = 0.25
const skateSpeed = 25
const epsilon = 1e-8

interface Attack {
  shape: Shape
  facing: V
  launch: number
  recover: number
  fired: boolean
  seenTell: boolean
}

interface Brain {
  attack: Attack | null
  waiting: number
  velocity: V
}

function crowded(foe: Foe, at: V, pack: readonly Foe[]) {
  return pack.some(other => other.id !== foe.id
    && length(delta(other.pos, at)) < (other.radius + foe.radius) * 0.85)
}

function inReach(foe: Foe, target: V, arena: Arena) {
  const away = delta(target, foe.pos)
  const d = length(away)
  if (d > stats[foe.kind].reach || !arena.clear(foe.pos, target)) return false
  if (foe.kind === 'reel' && !traversable(arena, foe.pos, target, BEAD_RADIUS)) return false
  // A cornered Reel can shoot its way out. Otherwise roll back to mid-range.
  if (foe.kind === 'reel' && d < 4.5) {
    const retreat = unit(away, foe.facing)
    const end = arena.sweep(foe.pos, retreat, foe.radius)
    return length(delta(foe.pos, end)) < 0.8
  }
  return true
}

// Lock the three paths against cover once, for both the floor ink and the shots.
function fan(at: V, facing: V, arena: Arena): Shape {
  const angle = Math.atan2(facing.z, facing.x)
  const ray = (a: number) => arena.cast(at, { x: 12 * Math.cos(a), z: 12 * Math.sin(a) }, BEAD_RADIUS)
  return { type: 'fan', at, ends: [ray(angle - Math.PI / 14), ray(angle), ray(angle + Math.PI / 14)] }
}

function begin(foe: Foe, target: V, arena: Arena, now: number, dt: number): Attack | null {
  const { pos, kind } = foe
  const facing = unit(delta(pos, target), foe.facing)
  const launch = now + stats[kind].windup
  let active = dt
  let shape: Shape
  switch (kind) {
    case 'tack': {
      const b = arena.cast(pos, scale(facing, 5), foe.radius)
      const distance = length(delta(pos, b))
      if (distance + foe.radius < length(delta(pos, target))) return null
      shape = { type: 'line', a: pos, b, width: 2 * foe.radius }
      active = Math.max(dt, distance / skateSpeed)
      break
    }
    case 'reel':
      shape = fan(pos, facing, arena)
      break
    case 'press':
      // The closing ring uses tell progress. Keep the whole impact disc fixed.
      shape = { type: 'disc', at: pos, radius: 2.5 }
      break
  }
  return { shape, facing, launch, recover: launch + active, fired: false, seenTell: false }
}

function execute(foe: Foe, attack: Attack, target: V, arena: Arena, now: number, dt: number): Intent {
  const { id, kind } = foe
  const remaining = attack.launch - now
  const duration = stats[kind].windup
  if (attack.shape.type === 'fan' && remaining >= duration / 3 - epsilon) {
    const aim = unit(delta(attack.shape.at, target), attack.facing)
    if (aim.x !== attack.facing.x || aim.z !== attack.facing.z) {
      attack.facing = aim
      attack.shape = fan(attack.shape.at, aim, arena)
    }
  }
  const { facing, shape } = attack
  const base = { id, facing, velocity: still }
  if (remaining > epsilon) {
    return { ...base, pose: 'windup', attack: { shape, duration, remaining, fire: false } }
  }
  if (now + epsilon >= attack.recover) return { ...base, pose: 'recover' }

  // Combat resolves the entire locked shape once. Later charge ticks only
  // move the Tack, including a fractional last step on a clipped lane.
  const pulse = attack.fired ? {} : { attack: { shape, duration, remaining: 0, fire: true } }
  attack.fired = true
  if (shape.type === 'line') {
    const distanceLeft = length(delta(shape.a, shape.b)) + remaining * skateSpeed
    const speed = Math.min(skateSpeed, Math.max(0, distanceLeft) / dt)
    return { ...base, ...pulse, pose: 'charge', velocity: scale(facing, speed) }
  }
  return { ...base, ...pulse, pose: kind === 'press' ? 'stamp' : 'fire' }
}

export function createEnemies(): EnemiesModule {
  const brains = new Map<number, Brain>()
  const navigator = createNavigator()
  let now = 0
  let nextStart = 0

  function reset() {
    brains.clear()
    navigator.reset()
    now = nextStart = 0
  }

  return {
    reset,
    spawn(kind, id, pos, facing) {
      const { radius, hp } = stats[kind]
      return makeActor(id, kind, pos, unit(facing, { x: 0, z: 1 }), radius, hp)
    },
    think(frame, arena, dt) {
      const tailor = frame.actors.find(a => a.kind === 'tailor' && a.hp > 0)
      if (frame.phase !== 'fight' || !tailor) {
        reset()
        return []
      }
      const pack = frame.actors.filter((a): a is Foe => a.kind !== 'tailor' && a.hp > 0 && a.pose !== 'fall')
      for (const id of brains.keys()) {
        if (!pack.some(a => a.id === id)) brains.delete(id)
      }

      const active: Attack[] = []
      const ready: Foe[] = []
      for (const foe of pack) {
        const { id, kind, pose, tell } = foe
        let brain = brains.get(id)
        if (!brain) {
          brain = { attack: null, waiting: 0, velocity: still }
          brains.set(id, brain)
        }
        const attack = brain.attack
        // Combat can drop a tell even if the hit's stun has already expired.
        if (attack && pose === 'windup') attack.seenTell = true
        const interrupted = attack && !attack.fired
          && (pose === 'recover' || (attack.seenTell && (!tell || pose !== 'windup')))
        if (foe.stun > 0 || pose === 'stun' || (kind === 'press' && foe.guardBreak > 0) || interrupted) {
          brain.attack = null
          brain.waiting = 0
          brain.velocity = still
          continue
        }
        if (attack && now + epsilon < attack.recover + stats[kind].recovery) {
          if (now + epsilon < attack.recover) active.push(attack)
          continue
        }
        brain.attack = null
        if (inReach(foe, tailor.pos, arena)) {
          brain.waiting += dt
          ready.push(foe)
        } else brain.waiting = 0
      }

      // Reserve both the cue and its future impact. A Tack can otherwise
      // overtake a Press and land on the same tick, despite staggered cues.
      if (active.length < 2 && now + epsilon >= nextStart) {
        ready.sort((a, b) => brains.get(b.id)!.waiting - brains.get(a.id)!.waiting || a.id - b.id)
        for (const foe of ready) {
          const launch = now + stats[foe.kind].windup
          if (active.some(a => Math.abs(a.launch - launch) < stagger - epsilon)) continue
          if (crowded(foe, foe.pos, pack)) continue
          const attack = begin(foe, tailor.pos, arena, now, dt)
          if (!attack) continue
          if (attack.shape.type === 'line' && crowded(foe, attack.shape.b, pack)) continue
          const brain = brains.get(foe.id)!
          brain.attack = attack
          brain.waiting = 0
          brain.velocity = still
          nextStart = now + stagger
          break
        }
      }

      const intents = pack.map((foe): Intent => {
        const brain = brains.get(foe.id)!
        const { id, facing } = foe
        if (foe.stun > 0) return { id, facing, velocity: still, pose: 'stun' }
        if (foe.kind === 'press' && foe.guardBreak > 0) return { id, facing, velocity: still, pose: 'recover' }
        if (brain.attack) return execute(foe, brain.attack, tailor.pos, arena, now, dt)
        const via = navigator.waypoint(arena, foe, tailor.pos)
        const velocity = steer(foe, pack, tailor.pos, via, brain.velocity, arena, dt)
        brain.velocity = velocity
        const aim = foe.kind === 'press' ? delta(foe.pos, tailor.pos) : velocity
        return { id, facing: unit(aim, facing), velocity, pose: length(velocity) > 0.05 ? 'move' : 'idle' }
      })
      now += dt
      return intents
    },
  }
}
