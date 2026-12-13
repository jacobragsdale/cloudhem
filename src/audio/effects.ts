import { DT, ROOF, TAILOR_HP, type EnemyKind, type Frame, type GameEvent, type V } from '../shared'
import type { Synth } from './synth'

function panAt(x: number) {
  return Math.min(0.86, Math.max(-0.86, x * 1.7 / ROOF.width))
}

function thread(s: Synth, at: number, event: Extract<GameEvent, { type: 'dash' | 'snap' }>) {
  const left = panAt(event.a.x)
  const right = panAt(event.b.x)
  const pan = (left + right) / 2
  if (event.type === 'dash') {
    s.play({ at, pan, wave: 'noise', hz: 710, to: 6300, attack: 0.057, length: 0.21, gain: 0.29 })
    // The teeth get closer together as the spool accelerates.
    for (let i = 0; i < 6; i++) {
      s.play({ at: at + i * (0.035 - i * 0.0017), pan: left + (right - left) * i / 5,
        hz: 750 + i * 163, wave: 'triangle', length: 0.046, gain: 0.047 })
    }
    return
  }

  const bus = 'accent'
  s.duck(at)
  s.play({ bus, at, pan, wave: 'noise', hz: 6800, to: 1850, length: 0.09, gain: 0.32, attack: 0.001 })
  s.play({ bus, at, pan, wave: 'triangle', hz: 490, to: 440, slide: 0.026, length: 0.74, gain: 0.18 })
  for (let i = 0; i < event.hits.length; i++) {
    s.play({ bus, at: at + 0.027 + i * 0.051, pan, hz: 440 * (i + 2),
      length: 0.85, gain: 0.121 / Math.sqrt(i + 1), echo: true })
  }
}

function windup(s: Synth, at: number, pan: number, kind: EnemyKind, owner: number, length: number) {
  const cue = { bus: 'warning', owner, at, pan, length } as const
  s.duck(at)
  switch (kind) {
    case 'tack':
      for (const offset of [0, 0.089]) {
        s.play({ ...cue, at: at + offset, wave: 'noise', hz: 4800, to: 1300, q: 3, length: 0.095, gain: 0.33 })
        s.play({ ...cue, at: at + offset, wave: 'triangle', hz: offset ? 990 : 680, length: 0.145, gain: 0.09 })
      }
      break
    case 'reel':
      s.play({ ...cue, hz: 487, to: 1280, attack: length * 0.83, gain: 0.078, swell: true })
      s.play({ ...cue, wave: 'noise', hz: 975, to: 2560, q: 10, attack: length * 0.64, gain: 0.21, swell: true })
      break
    case 'press':
      s.play({ ...cue, wave: 'noise', hz: 170, to: 910, q: 1.8, attack: length * 0.8, gain: 0.48, swell: true })
      s.play({ ...cue, wave: 'triangle', hz: 56, to: 126, attack: length * 0.72, gain: 0.18, swell: true })
      break
  }
}

function launch(s: Synth, at: number, pan: number, kind: EnemyKind) {
  const bus = 'accent'
  s.duck(at)
  switch (kind) {
    case 'tack':
      s.play({ bus, at, pan, wave: 'noise', hz: 5900, to: 440, length: 0.42, gain: 0.26 })
      s.play({ bus, at, pan, wave: 'triangle', hz: 470, to: 135, length: 0.24, gain: 0.132 })
      break
    case 'reel':
      for (const i of [-1, 0, 1]) {
        s.play({ bus, at: at + (i + 1) * 0.029, pan: pan + i * 0.13, hz: 1510 + i * 230,
          to: 537 + i * 61, slide: 0.096, length: 0.38, gain: 0.11 })
      }
      break
    case 'press':
      s.play({ bus, at, pan, hz: 166, to: 39, slide: 0.13, length: 0.93, gain: 0.33 })
      s.play({ bus, at, pan, wave: 'noise', hz: 1900, to: 160, length: 0.56, gain: 0.52 })
      s.play({ bus, at, pan, wave: 'triangle', hz: 307, to: 272, length: 0.68, gain: 0.108 })
      break
  }
}

function spill(s: Synth, at: number) {
  for (let i = 0; i < TAILOR_HP; i++) {
    const hz = 1250 + Math.random() * 850
    const pan = Math.random() - 0.5
    const time = at + 0.038 + i * 0.071
    s.play({ bus: 'accent', at: time, pan, hz, wave: 'triangle', length: 0.23, gain: 0.082 })
    s.play({ at: time, pan, hz: hz * 1.63, length: 0.125, gain: 0.046 })
    s.play({ at: time + 0.094, pan, hz, length: 0.107, gain: 0.041 })
  }
}

// A frontal block emits neither hit nor break. Colour the swing at contact using
// the visible guard and swing arc. Audio has no arena queries for occlusion.
interface Swing {
  origin: V
  facing: V
  thrust: boolean
  contactTick: number
}

function deflect(s: Synth, at: number, frame: Frame, swing: Swing) {
  const press = frame.actors.find(actor => actor.kind === 'press')
  if (!press || press.guardBreak || frame.phase !== 'fight') return
  const dx = press.pos.x - swing.origin.x
  const dz = press.pos.z - swing.origin.z
  const distance = Math.hypot(dx, dz)
  const forward = dx * swing.facing.x + dz * swing.facing.z
  if (dx * press.facing.x + dz * press.facing.z >= -0.5 * distance) return
  if (swing.thrust) {
    const along = Math.max(0, Math.min(2.85, forward))
    const gap = Math.hypot(dx - swing.facing.x * along, dz - swing.facing.z * along)
    if (gap > press.radius + 0.22) return
  } else if (distance > 2 + press.radius || forward < distance * Math.cos(70 * Math.PI / 180)) return

  const pan = panAt(press.pos.x)
  s.play({ at, pan, wave: 'triangle', hz: 1123, to: 1393, length: 0.34, gain: 0.127 })
  s.play({ at, pan, hz: 2661, length: 0.61, gain: 0.081 })
}

export class Effects {
  private swing: Swing | undefined

  constructor(private readonly synth: Synth) {}

  sync(frame: Frame, events: readonly GameEvent[], at: number) {
    const s = this.synth
    for (const event of events) {
      if ('a' in event) {
        if (event.type === 'snap') this.swing = undefined
        thread(s, at, event)
        continue
      }
      if (!('at' in event)) continue
      const pan = panAt(event.at.x)
      switch (event.type) {
        case 'swing': {
          const n = event.combo
          const player = frame.actors.find(actor => actor.id === event.id)
          if (player) {
            const elapsed = Math.round(player.poseTime / DT)
            this.swing = { origin: event.at, facing: player.facing, thrust: n === 3,
              contactTick: frame.tick + (n === 3 ? 4 : 2) - elapsed }
          }
          s.play({ at, pan, wave: 'noise', hz: 2200 + n * 1250, to: 940, attack: 0.015,
            length: 0.14 + n * 0.026, gain: 0.13 + n * 0.048 })
          s.play({ at, pan, hz: 470 + n * 184, to: 190 + n * 95, length: 0.155, gain: n * 0.025 })
          if (n === 3) s.play({ at, pan, hz: 248, to: 80, length: 0.24, gain: 0.14 })
          break
        }
        case 'cut':
          s.play({ at, pan, wave: 'noise', hz: 7400, to: 3700, length: 0.084, gain: 0.22 })
          s.play({ at: at + 0.024, pan, hz: 2670, to: 1900, length: 0.067, gain: 0.064 })
          break
        case 'knot':
          s.play({ at, pan, hz: 370, to: 1060, slide: 0.049, length: 0.22, gain: 0.145 })
          s.play({ at: at + 0.048, pan, wave: 'noise', hz: 3300, q: 8, length: 0.127, gain: 0.21 })
          break
        case 'heal':
          s.play({ at, pan, hz: 420, to: 1200, slide: 0.092, length: 0.35, gain: 0.13 })
          for (const [i, hz] of [880, 1174.66, 1761].entries()) {
            s.play({ at: at + 0.057 * (i + 1), pan, hz, length: 1.52, gain: 0.076, echo: true })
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
        case 'break':
          s.stop('warning', event.id)
          s.duck(at)
          s.play({ at, pan, wave: 'noise', hz: 5400, to: 610, length: 0.48, gain: 0.37 })
          for (const [i, hz] of [1860, 3230, 920, 2470].entries()) {
            s.play({ at: at + i * 0.033, pan, hz, to: hz * 0.88, length: 0.41, gain: 0.073 })
          }
          break
        case 'fall':
          s.stop('warning', event.id)
          if (event.kind === 'press') s.stop('music', event.id)
          if (event.kind === 'tailor') spill(s, at)
          else {
            s.play({ at, pan, hz: 198, to: 41, wave: 'triangle', length: 0.56, gain: 0.15 })
            s.play({ at, pan, wave: 'noise', hz: 2800, to: 200, length: 0.37, gain: 0.23 })
          }
          break
      }
    }
    if (this.swing && frame.tick >= this.swing.contactTick) {
      deflect(s, at, frame, this.swing)
      this.swing = undefined
    }
  }
}
