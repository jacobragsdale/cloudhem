import type { CombatModule, GameEvent } from '../shared'
import { tickActor } from './actors'
import { fire, moveEnemy, moveShots } from './hostiles'
import { Tailor } from './tailor'

function hitStop(events: GameEvent[]) {
  if (events.some(event => event.type === 'snap' && event.hits.length > 1)) return 4
  return events.some(event => event.type === 'hit' || event.type === 'knot') ? 2 : 0
}

export function createCombat(nextId: () => number): CombatModule {
  let tailor = new Tailor()

  return {
    key(code, down) { tailor.input.key(code, down) },
    clearInput() { tailor.clearInput() },
    reset() { tailor = new Tailor() },
    step(frame, intents, arena, dt) {
      const events: GameEvent[] = []
      if (!frame.started || frame.phase === 'down') {
        return { actors: frame.actors, shots: frame.shots, thread: frame.thread, events, hitStopTicks: 0 }
      }

      const actors = frame.actors.map(actor => tickActor(actor, dt))
      const player = actors.find(actor => actor.kind === 'tailor')!
      const foes = actors.filter(actor => actor !== player && actor.hp > 0)
      const launching = []
      for (const foe of foes) {
        const intent = intents.find(action => action.id === foe.id)
        moveEnemy(foe, intent, arena, dt, events)
        if (intent?.attack?.fire) launching.push(foe)
      }

      const action = tailor.step(player, foes, frame, arena, dt, events)
      const shots = moveShots(action.shots, player, action.dodging, arena, dt, events)
      for (const foe of launching) fire(foe, player, action.dodging, shots, nextId, events)

      return {
        actors: actors.filter(actor => actor === player || actor.hp > 0),
        shots, thread: action.thread, events, hitStopTicks: hitStop(events),
      }
    },
  }
}
