import { ROOF, WHEEL, type Actor, type Frame, type Phase } from '../shared'
import { EIGHTH, PULSE, Synth } from './synth'

const BAR = PULSE * 2
const LOOKAHEAD = 0.15
const melody = [293.66, 0, 0, 440, 0, 659.26, 349.23] // D4 · A4 E5 · F4 · rest
const fifths = [[146.83, 220], [174.61, 261.63], [130.81, 196], [196, 293.66]]

function wheel(s: Synth, at: number, step: number) {
  const bus = 'music'
  // Slowly change the colour beneath the same four notes over eight bars.
  if (step % 12 === 0) {
    const pair = fifths[(step / 12) % fifths.length]!
    for (const [i, hz] of pair.entries()) {
      s.play({ bus, at, hz, to: hz * (i ? 1.003 : 0.996), pan: i ? 0.46 : -0.46,
        wave: 'triangle', attack: BAR, length: BAR * 2.5, gain: 0.023, swell: true })
    }
  }
  if (step % 3 === 0) {
    const pan = WHEEL.at.x / ROOF.width * 2
    s.play({ bus, at, pan, hz: step % 6 ? 730 : 860, to: 470, length: 0.07, gain: 0.052 })
    s.play({ bus, at, pan, wave: 'noise', hz: 3600, q: 2, length: 0.049, gain: 0.09 })
  }

  const hz = melody[step % 12]
  if (hz) {
    const pan = step % 24 < 12 ? -0.2 : 0.13
    const length = hz > 400 ? 0.88 : 1.72
    s.play({ bus, at, pan, wave: 'triangle', hz: hz * 1.008, to: hz, slide: 0.045,
      length, attack: 0.009, gain: 0.092, echo: true })
    s.play({ bus, at, pan: -pan, hz: hz * 0.996, length: length * 1.3, attack: 0.048, gain: 0.048 })
    s.play({ bus, at, pan, hz: hz * 2.003, length: 0.38, gain: 0.024 })
  }
  if (step % 24 === 19) {
    s.play({ bus, at, wave: 'noise', hz: 480, to: 1350, pan: -0.4, attack: 0.62,
      length: 1.47, gain: 0.12, swell: true })
  }
}

function fight(s: Synth, at: number, step: number, press: Actor | undefined) {
  const bus = 'music'
  const beat = step % 6
  if (beat === 0 || beat === 3) {
    const hz = beat === 0 ? 73.42 : 55 // D2, A1
    const gain = step < 6 ? 0.075 : 0.108
    s.play({ bus, at, hz, attack: 0.041, hold: 0.19, length: 0.64, gain, swell: true })
    s.play({ bus, at, hz: hz * 2.006, wave: 'triangle', attack: 0.027, length: 0.76, gain: gain * 0.56 })
    s.play({ bus, at, hz: 146, to: 46, slide: 0.09, length: 0.37, gain: beat ? 0.075 : 0.16 })
    s.play({ bus, at, wave: 'noise', hz: beat ? 1220 : 520, to: beat ? 510 : 180,
      q: 5, length: 0.32, gain: 0.37 })
  }
  if (beat === 2 || step % 12 === 11) {
    s.play({ bus, at, wave: 'noise', hz: 4550, to: 2390, q: 2, length: 0.11, gain: 0.09, pan: -0.32 })
  }
  if (press && (beat === 1 || beat === 4 || step % 12 === 5)) {
    const hz = beat === 1 ? 520 : 392
    const pan = press.pos.x / ROOF.width
    const owner = press.id
    s.play({ bus, at, pan, owner, hz, to: hz * 0.76, length: 0.099, gain: 0.071 })
    s.play({ bus, at, pan, owner, wave: 'noise', hz: hz * 4.8, q: 6, length: 0.073, gain: 0.19 })
  }
}

function wind(s: Synth, at: number, phase: Phase) {
  const bus = 'air'
  const gain = phase === 'down' ? 0.052 : 0.098
  for (const pan of [-0.64, 0.64]) {
    const hz = 235 + Math.random() * 320
    s.play({ bus, at, pan, wave: 'noise', hz, to: 800 - hz, gain, length: 5, attack: 2.5, swell: true })
  }
  if (phase === 'release') {
    s.play({ bus, at, wave: 'noise', hz: 588, to: 582, q: 32, gain: 0.29, length: 5, attack: 2.5, swell: true })
    s.play({ bus, at, hz: 220.3, gain: 0.009, length: 5, attack: 2.5, swell: true })
  }
}

// The snap supplies the absent fourth pulse. Let the sixth outlast the chord.
function bloom(s: Synth, now: number) {
  const bus = 'music'
  for (const [i, hz] of [146.83, 220, 349.23, 493.88, 587.33].entries()) {
    const at = now + i * 0.046
    const pan = (i - 2) * 0.27
    s.play({ bus, at, hz, pan, wave: 'triangle', attack: 0.27, length: 8, gain: 0.064, echo: true })
    s.play({ bus, at, hz: hz * 1.004, pan: -pan, attack: 0.78, length: 10, gain: 0.038 })
  }
  s.play({ bus, at: now, hz: 987.77, attack: 0.026, length: 10, gain: 0.088, echo: true })
  s.play({ bus, at: now, hz: 1976.8, attack: 0.012, length: 4.6, gain: 0.027 })
}

function rain(s: Synth, at: number) {
  // Separate low gutter wash, mid-distance spray and fine patter on the tiles.
  for (const [i, hz] of [380, 1550, 5300].entries()) {
    const pan = (i - 1) * 0.58
    s.play({ bus: 'air', at, pan, wave: 'noise', hz, to: hz * (0.75 + Math.random() * 0.5),
      q: 0.8, attack: 4, length: 8, gain: 0.18 / (i + 1), swell: true })
  }
}

export class Score {
  private phase?: Phase
  private origin = 0
  private step = 0
  private fightStart = 0
  private drumStep = 0
  private gust = 0
  private drop = 0

  constructor(private readonly synth: Synth) {}

  private enter(phase: Phase, now: number) {
    const s = this.synth
    if (!this.phase) {
      this.origin = now + 0.025
      this.gust = now
    }
    if (phase === 'fight') {
      // The wheel may already have queued the next downbeat. Drums have their own cursor.
      this.fightStart = Math.ceil((now - this.origin) / BAR) * 6
      this.drumStep = this.fightStart
    } else if (phase === 'release' || phase === 'down') {
      s.stop('music')
      s.stop('warning')
      this.gust = now
      if (phase === 'down') {
        s.play({ bus: 'air', at: now, hz: 220, to: 146.83, slide: 0.86, wave: 'triangle',
          gain: 0.066, attack: 0.1, length: 3.7 })
      }
    } else if (phase === 'rain') {
      bloom(s, now)
      this.gust = now
      this.drop = now + EIGHTH
      this.origin = now
    }
    this.phase = phase
  }

  sync(frame: Frame, now: number) {
    const { phase } = frame
    if (phase !== this.phase) this.enter(phase, now)
    const until = now + LOOKAHEAD
    const s = this.synth
    if (this.gust < until) {
      this.gust = Math.max(this.gust, now)
      if (phase === 'rain') rain(s, this.gust)
      else wind(s, this.gust, phase)
      this.gust += phase === 'rain' ? 4 : 2 * BAR
    }
    if (phase === 'rain') {
      this.drop = Math.max(this.drop, now)
      while (this.drop < until) {
        const hz = 680 + Math.random() * 2600
        s.play({ bus: 'air', at: this.drop, hz, to: hz * 1.34, slide: 0.034,
          gain: 0.012 + Math.random() * 0.028, length: 0.13, pan: Math.random() * 1.8 - 0.9 })
        // From even eighths to a scatter of individual drops.
        const density = Math.min(1, (this.drop - this.origin) / (4 * BAR))
        this.drop += EIGHTH * (1 - density) + density * (0.045 + Math.random() * 0.12)
      }
      return
    }
    if (phase !== 'quiet' && phase !== 'fight') return

    // Skip stale notes after a stall. Derive all times from one epoch to avoid drift.
    const first = Math.ceil((now - this.origin) / EIGHTH)
    this.step = Math.max(this.step, first)
    while (this.origin + this.step * EIGHTH < until) {
      wheel(s, this.origin + this.step * EIGHTH, this.step)
      this.step++
    }
    if (phase === 'fight') {
      const press = frame.actors.find(actor => actor.kind === 'press' && actor.hp > 0)
      this.drumStep = Math.max(this.drumStep, first)
      while (this.origin + this.drumStep * EIGHTH < until) {
        fight(s, this.origin + this.drumStep * EIGHTH, this.drumStep - this.fightStart, press)
        this.drumStep++
      }
    }
  }
}
