import type { AudioModule } from '../shared'
import { Effects } from './effects'
import { Score } from './score'
import { Synth } from './synth'

// Device and autoplay policy can reject context operations synchronously or later.
function request(ctx: AudioContext, action: 'resume' | 'suspend' | 'close') {
  try {
    void ctx[action]().catch(() => {})
  } catch {
    // The game always remains playable without audio.
  }
}

export function createAudio(): AudioModule {
  let synth: Synth | undefined
  let score: Score
  let effects: Effects
  let muted = false
  let paused = false
  let disposed = false
  let suspendTimer: number | undefined

  return {
    start() {
      if (disposed || typeof AudioContext === 'undefined') return
      if (synth) {
        if (!paused) request(synth.ctx, 'resume')
        return
      }
      let ctx: AudioContext | undefined
      try {
        ctx = new AudioContext({ latencyHint: 'interactive' })
        if (!paused) request(ctx, 'resume')
        synth = new Synth(ctx)
        synth.audible(!muted && !paused)
        score = new Score(synth)
        effects = new Effects(synth)
      } catch {
        if (ctx) request(ctx, 'close')
        synth = undefined
      }
    },

    sync(frame, events) {
      if (!synth || paused || !frame.started) return
      if (events.some(event => event.type === 'reset')) {
        synth.reset()
        score = new Score(synth)
        effects = new Effects(synth)
      }
      if (synth.ctx.state !== 'running') return
      const now = synth.ctx.currentTime
      effects.sync(frame, events, now)
      score.sync(frame, now)
    },

    mute(on) {
      muted = on
      synth?.audible(!paused && !muted)
    },

    pause(value) {
      if (paused === value) return
      paused = value
      if (!synth) return
      clearTimeout(suspendTimer)
      synth.audible(!paused && !muted)
      const { ctx } = synth
      // Let the master fade before freezing the audio clock, including pending tells.
      if (paused) suspendTimer = window.setTimeout(() => request(ctx, 'suspend'), 45)
      else request(ctx, 'resume')
    },

    dispose() {
      disposed = true
      clearTimeout(suspendTimer)
      if (!synth) return
      synth.dispose()
      request(synth.ctx, 'close')
      synth = undefined
    },
  }
}
