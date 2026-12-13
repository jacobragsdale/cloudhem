import type { AudioModule } from '../shared'

export function createAudio(): AudioModule {
  return {
    start() {},
    sync() {},
    mute() {},
    pause() {},
    dispose() {},
  }
}
