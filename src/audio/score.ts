import { ROOF, WHEEL, type Actor, type Frame, type Phase } from '../shared'
import { EIGHTH, PULSE, Synth } from './synth'

const BAR = PULSE * 2
const LOOKAHEAD = 0.15
const D4 = 293.66
const A4 = 440
const F4 = 349.23
const B5 = 987.77
const motif = [[D4], [A4, 659.26], [F4], []]
const pads = [[D4 / 2, A4 / 2], [D4 / 2, F4 / 2], [130.81, 196], [98, D4 / 2]]

// Drift the two oscillators apart across the stereo field. Open the filter
// more slowly than the attack so the overtones emerge through the sustain.
function pad(s: Synth, at: number, hz: number, pan: number, bloom = false) {
  const attack = bloom ? 1.9 : 0.86
  const length = bloom ? 9.5 : 3 * BAR
  const gain = bloom ? 0.044 : 0.031
  const note = { bus: 'music', at, length, swell: true } as const
  s.play({ ...note, pan, attack, gain, wave: 'sawtooth', hz: hz * 0.997,
    cutoff: [hz * 1.15, hz * (bloom ? 6 : 3.1), attack * 1.65] })
  s.play({ ...note, pan: -pan, attack: attack * 1.26, gain: gain * 0.8,
    wave: 'triangle', hz, to: hz * 1.004 })
}

function wheel(s: Synth, at: number, step: number) {
  const bus = 'music'
  if (step % 12 === 0) {
    const pair = pads[(step / 12) % pads.length]!
    for (const [i, hz] of pair.entries()) pad(s, at, hz, i ? 0.54 : -0.42)
  }
  if (step % 3 === 0) {
    const pan = WHEEL.at.x / ROOF.width * 2
    s.play({ bus, at, pan, hz: step % 6 ? 1175 : 1480, to: 620, slide: 0.025, length: 0.09, gain: 0.047 })
    s.play({ bus, at, pan, wave: 'noise', hz: 4100, q: 2, length: 0.045, gain: 0.105 })

    // The fourth pulse belongs to the wheel alone. Both rims of the
    // second pulse are struck together, on opposite sides of the room.
    const notes = motif[(step / 3) % 4]!
    for (const [i, hz] of notes.entries()) {
      s.glass({ bus, at, hz, pan: i ? 0.34 : -0.19, echo: true,
        length: notes.length === 1 ? 1.95 : 1.18, gain: notes.length === 1 ? 0.14 : i ? 0.083 : 0.106 })
    }
  }
  if (step % 24 === 18) {
    s.play({ bus: 'air', at, wave: 'noise', hz: 360, to: 980, q: 3,
      pan: -0.72, panTo: 0.5, attack: 0.71, length: 1.69, gain: 0.21, swell: true })
    s.play({ bus: 'air', at, wave: 'noise', hz: 854, to: 894, q: 46,
      pan: -0.4, attack: 0.53, length: 1.42, gain: 0.31, swell: true })
  }
}

function fight(s: Synth, at: number, step: number, press: Actor | undefined) {
  const bus = 'music'
  const beat = step % 6
  if (beat === 0 || beat === 3) {
    const hz = beat === 0 ? D4 / 4 : A4 / 8
    // The sub swells behind the kick. Close the saw before the next pluck.
    s.play({ bus, at, hz, attack: 0.054, hold: 0.12, length: 0.53, gain: 0.124, swell: true })
    s.play({ bus, at, hz: hz * 1.004, wave: 'sawtooth', cutoff: [720, 112, 0.28], q: 4,
      attack: 0.017, length: 0.51, gain: 0.107, swell: true })
    s.play({ bus, at, hz: 172, to: 46, slide: 0.064, length: 0.34, gain: beat ? 0.142 : 0.215 })
    s.play({ bus, at, wave: 'noise', hz: beat ? 2350 : 810, to: beat ? 490 : 145,
      slide: 0.083, q: 4, length: beat ? 0.32 : 0.19, gain: beat ? 0.42 : 0.34 })
  }
  if (beat === 2 || step % 12 === 11) {
    s.play({ bus, at, wave: 'noise', hz: 6150, to: 2870, q: 2, length: 0.099, gain: 0.134, pan: -0.32 })
  }
  if (press && (beat === 1 || beat === 4 || step % 12 === 5)) {
    const hz = beat === 1 ? 520 : 392
    const pan = press.pos.x / ROOF.width
    const owner = press.id
    s.play({ bus, at, pan, owner, hz, to: hz * 0.72, slide: 0.026, length: 0.15, gain: 0.093 })
    s.play({ bus, at, pan, owner, wave: 'noise', hz: hz * 3.8, q: 7, length: 0.087, gain: 0.26 })
  }
}

function wind(s: Synth, at: number, phase: Phase) {
  const bus = 'air'
  for (const pan of [-0.64, 0.64]) {
    const hz = 235 + Math.random() * 320
    s.play({ bus, at, pan, wave: 'noise', hz, to: 800 - hz, gain: 0.088, length: 5, attack: 2.5, swell: true })
  }
  if (phase === 'release') {
    // One exposed, beating resonance. Overlap breaths indefinitely.
    for (const side of [-1, 1]) {
      s.play({ bus, at, pan: side * 0.58, hz: D4 + side * 0.49, gain: 0.018,
        attack: 1.24, length: 5, swell: true })
    }
    s.play({ bus, at, wave: 'noise', hz: 583, to: 592, q: 38,
      gain: 0.38, length: 5, attack: 2.5, swell: true })
  }
}

// Use the wind's voice budget for the five falling gems. A simultaneous
// multi-snap and fatal stamp can otherwise crowd out the last two impacts.
function spill(s: Synth, at: number, x: number) {
  const bus = 'air'
  for (const [offset, side, hz] of [
    [0.041, -0.24, A4 * 4], [0.164, 0.47, F4 * 4], [0.271, -0.61, D4 * 4],
    [0.352, 0.14, A4 * 2], [0.493, 0.68, D4 * 2],
  ] as const) {
    const pan = x * 0.6 / ROOF.width + side
    s.play({ bus, at: at + offset, pan, hz, length: 0.14, gain: 0.158, attack: 0.001 })
    s.play({ bus, at: at + offset, pan, hz: hz * 2.71, length: 0.081, gain: 0.067, attack: 0.001 })
  }
}

// The snap supplies pulse four. Sustain the high sixth past the opening Dm6.
function bloom(s: Synth, now: number) {
  const bus = 'music'
  s.glass({ bus, at: now, pan: 0, hz: B5, gain: 0.132, length: 4.8, echo: true })
  s.play({ bus, at: now, hz: B5 * 1.0015, gain: 0.031, length: 10.8, attack: 0.6, swell: true })
  for (const [i, hz] of [D4 / 2, A4 / 2, F4, B5 / 2].entries()) {
    pad(s, now + i * 0.063, hz, (i - 1.5) * 0.44, true)
  }
}

function rain(s: Synth, at: number) {
  // Gutter, distant mist and fine spray. Reverse the stereo drift each breath.
  for (const [i, hz] of [245, 1370, 6100].entries()) {
    const pan = (i - 1) * 0.48
    s.play({ bus: 'air', at, pan, panTo: -pan, wave: 'noise', hz, to: hz * (0.75 + Math.random() * 0.5),
      q: 0.72, attack: 4, length: 8, gain: 0.19 / (1 + i * 1.8), swell: true })
  }
}

function drop(s: Synth, at: number, elapsed: number) {
  const bus = 'air'
  const pan = Math.random() * 1.86 - 0.93
  const hz = 690 + Math.random() ** 2 * 2520
  s.play({ bus, at, pan, hz, to: hz * 1.47, slide: 0.032, attack: 0.001,
    length: 0.17, gain: 0.013 + Math.random() * 0.026 })
  s.play({ bus, at, pan, wave: 'noise', hz: hz * 2.1, length: 0.058, gain: 0.073 })

  // The first drops catch harmonics as the flowers open from the loom out.
  const ring = Math.round(elapsed / EIGHTH)
  if (ring >= 6 && ring <= 18 && ring % 2 === 0) {
    const hz = [D4 * 2, A4 * 2, B5, D4 * 4, F4 * 4, A4 * 4, B5 * 2][ring / 2 - 3]!
    const spread = ring / 20
    s.play({ bus: 'music', at, pan: ring % 4 ? spread : -spread, hz,
      attack: 0.036, length: 2.2, gain: 0.051, echo: true })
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

  private enter(frame: Frame, now: number) {
    const { phase } = frame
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
      s.stop('air')
      if (phase === 'down') spill(s, now, frame.actors.find(a => a.kind === 'tailor')?.pos.x ?? 0)
      this.gust = now
    } else if (phase === 'rain') {
      s.stop('air')
      bloom(s, now)
      this.gust = now
      this.drop = now + EIGHTH
      this.origin = now
    }
    this.phase = phase
  }

  sync(frame: Frame, now: number) {
    const { phase } = frame
    if (phase !== this.phase) this.enter(frame, now)
    if (phase === 'down') return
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
        const elapsed = this.drop - this.origin
        drop(s, this.drop, elapsed)
        // Keep time until the last flower harmonic, then dissolve into patter.
        const density = Math.min(1, Math.max(0, (elapsed - 3 * BAR) / (2 * BAR)))
        this.drop += EIGHTH * (1 - density) + density * (0.053 + Math.random() * 0.12)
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
