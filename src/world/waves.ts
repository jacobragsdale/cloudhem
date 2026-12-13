import {
  FINAL_KNOT, SHUTTER_WARNING, type Actor, type EnemyKind, type Frame, type GameEvent,
  type Shutter, type WorldOptions,
} from '../shared'
import { entrances } from './layout'

type Entry = [delay: number, side: Shutter['side'], kind: EnemyKind]
const score: Record<Frame['wave'], Entry[]> = {
  0: [],
  1: [[0, 'west', 'tack'], [1, 'east', 'tack']],
  2: [[0, 'north', 'reel'], [0.4, 'west', 'tack'], [1.6, 'west', 'tack']],
  3: [[0, 'north', 'press'], [0.3, 'east', 'reel'], [0.7, 'west', 'tack'], [1.6, 'east', 'tack']],
}
const breath = 1.2
const tolerance = 1e-8

export function createWaves(spawn: WorldOptions['spawn'], nextId: () => number) {
  let elapsed = 0
  let waiting: Entry[] = []
  const held = new Map<Shutter['side'], Actor>()

  function begin(wave: Frame['wave']) {
    elapsed = wave > 1 ? -breath : 0
    waiting = score[wave].slice()
    held.clear()
  }

  function step(frame: Frame, dt: number, events: GameEvent[]): Frame {
    elapsed += dt
    const actors = [...frame.actors]
    const shutters = frame.shutters.map((door): Shutter => {
      const { side, at } = door
      if (!door.incoming) {
        const index = waiting.findIndex(([delay, where]) => where === side && delay <= elapsed + tolerance)
        if (index < 0) return door
        const [, , kind] = waiting.splice(index, 1)[0]!
        events.push({ type: 'shutter', side, at, kind })
        return { ...door, incoming: kind, remaining: SHUTTER_WARNING }
      }

      const remaining = door.remaining - dt
      if (remaining > tolerance) return { ...door, remaining }

      // Ask Enemies for the true spawn radius once. Never skip a blocked
      // entry or let the next arrival shorten its warning.
      const facing = { x: -Math.sign(at.x), z: -Math.sign(at.z) }
      const actor = held.get(side) ?? spawn(door.incoming, nextId(), at, facing)
      if (actors.some(a => Math.hypot(a.pos.x - at.x, a.pos.z - at.z) < a.radius + actor.radius + 0.15)) {
        held.set(side, actor)
        return { ...door, remaining: 0 }
      }

      held.delete(side)
      actors.push(actor)
      events.push({ type: 'spawn', id: actor.id, kind: actor.kind, at })
      return { ...door, incoming: null, remaining: 0 }
    })

    if (waiting.length || shutters.some(s => s.incoming) || actors.length > 1) {
      return { ...frame, actors, shutters }
    }

    if (frame.wave === 3) {
      events.push({ type: 'phase', phase: 'release' })
      return {
        ...frame, phase: 'release', phaseTime: 0, shots: [], shutters: entrances,
        knot: { id: nextId(), at: FINAL_KNOT, kind: 'final' },
      }
    }
    const wave = frame.wave === 1 ? 2 : 3
    begin(wave)
    return { ...frame, wave }
  }

  return { begin, step }
}
