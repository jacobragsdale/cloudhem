import { makeActor, type EnemiesModule } from '../shared'

const health = { tack: 2, reel: 3, press: 6 }

export function createEnemies(): EnemiesModule {
  return {
    spawn: (kind, id, pos, facing) => makeActor(id, kind, pos, facing, 0.5, health[kind]),
    think: () => [],
    reset() {},
  }
}
