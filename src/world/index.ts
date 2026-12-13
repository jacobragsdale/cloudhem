import {
  FINAL_KNOT, KNOT_LOWER_TIME, LANDING, PRACTICE_KNOT, TAILOR_HP, makeActor,
  type Frame, type GameEvent, type WorldModule, type WorldOptions,
} from '../shared'
import { arena } from './arena'
import { entrances, wetCup, wetRadius } from './layout'
import { createOverlay } from './overlay'
import { buildRoom } from './room'
import { createWaves } from './waves'

const spillTime = 0.65
const bloomTime = 2

export function createWorld({ material, overlay, spawn }: WorldOptions): WorldModule {
  let serial = 0
  const nextId = () => ++serial
  const waves = createWaves(spawn, nextId)
  const scenery = buildRoom(material)
  const prompts = createOverlay(overlay)

  function landing(started: boolean, retry = false): Frame {
    const wave = retry ? 1 : 0
    waves.begin(wave)
    return {
      tick: 0, started, canRestart: false, phaseTime: 0,
      phase: retry ? 'fight' : 'quiet', wave,
      actors: [makeActor(nextId(), 'tailor', LANDING, { x: 0, z: -1 }, 0.4, TAILOR_HP)],
      shots: [], thread: null,
      knot: retry ? null : { id: nextId(), kind: 'practice', at: PRACTICE_KNOT },
      shutters: entrances, cup: { at: wetCup, used: false },
    }
  }

  let frame = landing(false)

  return {
    room: scenery.room, nextId, arena,
    get frame() { return frame },
    reset(mode) {
      frame = landing(true, mode === 'retry')
      scenery.reset(frame)
      prompts.reset(frame)
    },
    advance({ actors, shots, thread, events }, dt) {
      const emitted: GameEvent[] = []
      let next: Frame = { ...frame, actors, shots, thread, tick: frame.tick + 1, phaseTime: frame.phaseTime + dt }
      const tailor = actors.find(a => a.kind === 'tailor')!
      if (frame.phase === 'down') {
        next = { ...next, canRestart: next.phaseTime + 1e-8 >= spillTime }
      } else if (tailor.hp <= 0) {
        // Retire committed attacks so no warning outlives the fight.
        const survivors = actors.map((actor): typeof actor => {
          if (actor === tailor) return actor
          if (actor.tell) emitted.push({ type: 'cancel', id: actor.id, kind: actor.kind, at: actor.pos })
          return { ...actor, tell: null, pose: 'idle', poseTime: 0 }
        })
        next = {
          ...next, actors: survivors, phase: 'down', phaseTime: 0, canRestart: false, shots: [],
          thread: null, knot: null, shutters: entrances,
        }
        emitted.push({ type: 'phase', phase: 'down' })
      } else {
        const { cup, knot } = frame
        if (!cup.used && tailor.hp < tailor.maxHp &&
            Math.hypot(tailor.pos.x - cup.at.x, tailor.pos.z - cup.at.z) <= tailor.radius + wetRadius) {
          next = {
            ...next, cup: { ...cup, used: true },
            actors: actors.map(a => a === tailor ? { ...a, hp: a.hp + 1 } : a),
          }
          emitted.push({ type: 'heal', id: tailor.id, at: cup.at })
        }

        if (frame.phase === 'release' && !knot && next.phaseTime >= KNOT_LOWER_TIME) {
          next = { ...next, knot: { id: nextId(), at: FINAL_KNOT, kind: 'final' } }
        }
        if (knot && events.some(e => e.type === 'knot' && e.id === knot.id)) {
          if (knot.kind === 'practice') {
            next = { ...next, phase: 'fight', phaseTime: 0, knot: null, wave: 1 }
            waves.begin(1)
          } else {
            next = { ...next, phase: 'rain', phaseTime: 0, knot: null }
          }
          emitted.push({ type: 'phase', phase: next.phase })
        }
        if (next.phase === 'fight') next = waves.step(next, frame.phase === 'fight' && frame.tick > 0 ? dt : 0, emitted)
        if (next.phase === 'rain' && next.phaseTime + 1e-8 >= bloomTime) next = { ...next, canRestart: true }
      }
      scenery.update(next)
      prompts.update(next)
      frame = next
      return emitted
    },
    dispose() {
      scenery.dispose()
      prompts.dispose()
      overlay.replaceChildren()
    },
  }
}
