import type { CombatModule } from '../shared'

export function createCombat(_nextId: () => number): CombatModule {
  return {
    key() {},
    clearInput() {},
    reset() {},
    step({ actors, shots, thread }) {
      return { actors, shots, thread, events: [], hitStopTicks: 0 }
    },
  }
}
