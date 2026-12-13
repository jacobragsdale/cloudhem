import { ROOF, type EnemyKind, type Frame, type GameEvent } from '../shared'
import type { Synth } from './synth'

function panAt(x: number) {
  return Math.min(0.86, Math.max(-0.86, x * 1.7 / ROOF.width))
}

function blade(s: Synth, at: number, pan: number, combo: 1 | 2 | 3) {
  if (combo === 3) {
    // The point whistles, then locks into the stone on the fifth tick.
    s.play({ at, pan, wave: 'noise', hz: 760, to: 6400, slide: 0.082, attack: 0.071, length: 0.18, gain: 0.23 })
    s.play({ at, pan, hz: 550, to: 1760, slide: 0.078, attack: 0.07, length: 0.21, gain: 0.067 })
    s.play({ at: at + 0.083, pan, hz: 267, to: 82, slide: 0.061, length: 0.26, gain: 0.152 })
    return
  }
  const sweep = combo === 1 ? 0.13 : -0.13
  const arc = { at, pan: pan - sweep, panTo: pan + sweep, slide: 0.094, attack: 0.039 }
  s.play({ ...arc, wave: 'noise', hz: combo === 1 ? 5100 : 1700, to: combo === 1 ? 710 : 5800,
    q: 0.78, length: 0.19, gain: 0.235 })
  s.play({ ...arc, hz: combo === 1 ? 825 : 330, to: combo === 1 ? 248 : 990,
    wave: 'triangle', length: 0.17, gain: 0.074 })
}

function thread(s: Synth, at: number, event: Extract<GameEvent, { type: 'dash' | 'snap' }>) {
  const from = panAt(event.a.x)
  const to = panAt(event.b.x)
  if (event.type === 'dash') {
    const silk = { at, pan: from, panTo: to, slide: 0.15, wave: 'noise' } as const
    s.play({ ...silk, hz: 720, to: 7400, attack: 0.087, length: 0.22, gain: 0.25 })
    s.play({ ...silk, hz: 3910, to: 1175, q: 13, attack: 0.048, length: 0.21, gain: 0.29 })
    // The filament brushes three modes of a single resonator in flight.
    for (const [i, hz] of [587.33, 880, 1174.66].entries()) {
      s.play({ at: at + i * 0.057, pan: from + (to - from) * i / 2, hz: hz * 0.95, to: hz,
        slide: 0.031, attack: 0.023, length: 0.31, gain: 0.062 })
    }
    return
  }

  const bus = 'accent'
  const pan = (from + to) / 2
  s.duck(at)
  s.play({ bus, at, pan: from, panTo: to, wave: 'noise', hz: 7800, to: 1610,
    slide: 0.041, length: 0.093, gain: 0.32, attack: 0.001 })
  s.play({ bus, at, pan, wave: 'sawtooth', cutoff: [5600, 620, 0.079],
    hz: 495, to: 440, slide: 0.019, length: 0.32, gain: 0.116 })
  s.play({ bus, at, pan, hz: 440, length: 0.63, gain: 0.129, echo: true })
  for (let i = 0; i < event.hits.length; i++) {
    const position = (i + 1) / (event.hits.length + 1)
    s.play({ bus, at: at + 0.025 + i * 0.044, pan: from + (to - from) * position,
      hz: 440 * (i + 2), length: 0.46, gain: 0.15 / Math.sqrt(i + 1), echo: true })
  }
}

function windup(s: Synth, at: number, pan: number, kind: EnemyKind, owner: number, length: number) {
  const cue = { bus: 'warning', owner, at, pan, length } as const
  s.duck(at, length * 0.72)
  switch (kind) {
    case 'tack':
      for (const offset of [0, 0.093]) {
        s.play({ ...cue, at: at + offset, wave: 'noise', hz: 6100, to: 1210, slide: 0.036,
          q: 2, attack: 0.001, length: 0.098, gain: 0.37 })
        s.play({ ...cue, at: at + offset, wave: 'triangle', hz: offset ? 1510 : 960,
          to: offset ? 1140 : 650, slide: 0.014, length: 0.17, gain: 0.128 })
      }
      break
    case 'reel':
      // A breath and two converging pipes lock into a single bright fifth.
      s.play({ ...cue, hz: 440, to: 1320, attack: length * 0.84, gain: 0.068, swell: true })
      s.play({ ...cue, hz: 720, to: 1980, attack: length * 0.78, gain: 0.029, swell: true })
      s.play({ ...cue, wave: 'noise', hz: 880, to: 2640, q: 12, attack: length * 0.64, gain: 0.23, swell: true })
      break
    case 'press':
      s.play({ ...cue, wave: 'noise', hz: 124, to: 1130, q: 1.7, attack: length * 0.87, gain: 0.53, swell: true })
      s.play({ ...cue, wave: 'sawtooth', hz: 49, to: 104, cutoff: [125, 650, length],
        attack: length * 0.78, gain: 0.162, swell: true })
      s.play({ ...cue, wave: 'noise', hz: 360, to: 163, q: 8, attack: length * 0.61, gain: 0.48, swell: true })
      break
  }
}

function launch(s: Synth, at: number, pan: number, kind: EnemyKind) {
  const bus = 'accent'
  s.duck(at)
  switch (kind) {
    case 'tack':
      s.play({ bus, at, pan, wave: 'noise', hz: 5900, to: 440, slide: 0.134, length: 0.42, gain: 0.26 })
      s.play({ bus, at, pan, wave: 'triangle', hz: 470, to: 135, length: 0.24, gain: 0.132 })
      break
    case 'reel':
      for (const i of [-1, 0, 1]) {
        s.play({ bus, at: at + (i + 1) * 0.029, pan: pan + i * 0.13, hz: 1510 + i * 230,
          to: 537 + i * 61, slide: 0.096, length: 0.38, gain: 0.11 })
      }
      break
    case 'press':
      s.play({ bus, at, pan, hz: 192, to: 38, slide: 0.089, length: 0.62, gain: 0.35 })
      s.play({ bus, at, pan, wave: 'noise', hz: 2600, to: 142, slide: 0.146, length: 0.63, gain: 0.49 })
      s.play({ bus, at, pan, wave: 'triangle', hz: 309, to: 217, slide: 0.051, length: 0.57, gain: 0.119 })
      s.play({ at: at + 0.068, pan: -pan, wave: 'noise', hz: 385, to: 86, length: 0.55, gain: 0.42 })
      break
  }
}

function shatter(s: Synth, at: number, pan: number) {
  s.duck(at)
  s.play({ at, pan, wave: 'noise', hz: 6800, to: 510, slide: 0.12, length: 0.42, gain: 0.34 })
  s.play({ at, pan, hz: 530, to: 126, wave: 'triangle', slide: 0.073, length: 0.44, gain: 0.17 })
  for (const [i, hz] of [1860, 3230, 920, 2470].entries()) {
    s.play({ at: at + i * 0.031, pan, panTo: i % 2 ? 0.88 : -0.88, hz, to: hz * 0.78,
      slide: 0.145, length: 0.42, gain: 0.068 })
  }
}

export class Effects {
  constructor(private readonly synth: Synth) {}

  sync(frame: Frame, events: readonly GameEvent[], at: number) {
    const s = this.synth
    for (const event of events) {
      if ('a' in event) {
        thread(s, at, event)
        continue
      }
      if (!('at' in event)) continue
      const pan = panAt(event.at.x)
      switch (event.type) {
        case 'swing':
          blade(s, at, pan, event.combo)
          break
        case 'cut': {
          const hz = 2430 + Math.random() * 750
          s.play({ at, pan, wave: 'noise', hz: 7400, to: 3700, length: 0.084, gain: 0.18 })
          s.play({ at: at + 0.008, pan, hz, to: hz * 1.72, slide: 0.041, length: 0.106, gain: 0.061 })
          break
        }
        case 'knot':
          s.play({ at, pan, hz: 370, to: 1060, slide: 0.049, length: 0.22, gain: 0.105 })
          s.play({ at: at + 0.048, pan, wave: 'noise', hz: 3300, q: 8, length: 0.127, gain: 0.21 })
          break
        case 'heal':
          s.play({ at, pan, hz: 330, to: 880, slide: 0.082, length: 0.37, gain: 0.115 })
          for (const [i, hz] of [587.33, 880, 1174.66].entries()) {
            s.glass({ at: at + 0.074 * (i + 1), pan: pan * (1 - i / 3),
              hz, length: 1.6, gain: 0.098, echo: true })
          }
          break
        case 'shutter':
          for (let i = 0; i < 4; i++) {
            s.play({ at: at + i * 0.083, pan, wave: 'noise', hz: i % 2 ? 1280 : 2560,
              to: 380, q: 3, length: 0.16, gain: 0.29 })
          }
          break
        case 'spawn':
          s.play({ at, pan, hz: event.kind === 'press' ? 126 : 210, to: 71, length: 0.3, gain: 0.118 })
          break
        case 'windup': {
          const actor = frame.actors.find(a => a.id === event.id)
          const duration = actor?.tell?.remaining || { tack: 0.5, reel: 0.9, press: 1 }[event.kind]
          windup(s, at, pan, event.kind, event.id, duration)
          break
        }
        case 'cancel':
          s.stop('warning', event.id)
          s.play({ at, pan, wave: 'noise', hz: 1690, to: 213, length: 0.144, gain: 0.24 })
          s.play({ at, pan, hz: 1330, to: 326, slide: 0.053, length: 0.24, gain: 0.079 })
          break
        case 'fire':
          s.stop('warning', event.id)
          launch(s, at, pan, event.kind)
          break
        case 'hit': {
          s.duck(at)
          if (event.kind === 'tailor') {
            s.play({ bus: 'accent', at, pan, hz: 290, to: 75, wave: 'triangle', length: 0.43, gain: 0.24 })
            s.play({ at, pan, wave: 'noise', hz: 710, to: 216, length: 0.29, gain: 0.41 })
            break
          }
          const hz = 374 + Math.random() * 56
          s.play({ at, pan, hz, wave: 'triangle', to: hz * 0.69, length: 0.34, gain: 0.127 })
          s.play({ at, pan, hz: hz * 2.37, length: 0.17, gain: 0.081 })
          s.play({ at, pan, wave: 'noise', hz: 2800, length: 0.11, gain: 0.19 })
          break
        }
        case 'block':
          s.play({ at, pan, wave: 'triangle', hz: 1123, to: 1393, length: 0.34, gain: 0.127 })
          s.play({ at, pan, hz: 2661, length: 0.61, gain: 0.081 })
          break
        case 'break':
          s.stop('warning', event.id)
          shatter(s, at, pan)
          break
        case 'fall':
          s.stop('warning', event.id)
          if (event.kind === 'press') s.stop('music', event.id)
          if (event.kind !== 'tailor') {
            s.play({ at, pan, hz: 198, to: 41, wave: 'triangle', length: 0.56, gain: 0.15 })
            s.play({ at, pan, wave: 'noise', hz: 2800, to: 200, length: 0.37, gain: 0.23 })
          }
          break
      }
    }
  }
}
