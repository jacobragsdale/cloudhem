import { BED, FINAL_KNOT, KNOT_LOWER_TIME, LOOM, SHUTTER_WARNING, WHEEL, type Frame, type RoomGroup } from '../shared'
import { Blocks, clamp, ease, mix, noise, tau } from './blocks'
import { ink as c } from './print'

function diagram(b: Blocks, t: number) {
  const u = t % 2.65
  const travel = ease((u - 0.25) / 0.73)
  b.push(0, 0.073, 0, 2.32)
  for (const s of [-1, 1]) {
    const on = s === 1 ? u > 0.9 && u < 1.8 : u < 0.62
    b.push(0.095 * s, 0, 2.4 * s, -s * 0.19)
    for (const i of [-1, 1]) {
      const size = i === 1 ? 0.39 : 0.265
      b.put('disc', on ? c.white : c.chalk, 0, 0.006, i * 0.215, size, 1, size * 1.18, 0, 0, 0, on ? 'solid' : 'ghost')
    }
    b.pop()
    for (let i = 0; i < 4; i++) {
      b.put('plane', c.chalk, 0, 0, s * (1.89 - i * 0.34), 0.068, 1, 0.21, 0, 0, 0, 'solid')
    }
    b.line(c.chalk, 0, 1.78, s * 0.28, 1.44, 0.007, 0.072)
  }
  if (u > 0.25 && u < 1.64) {
    b.line(c.white, 0, -2.4, 0, -2.4 + travel * 4.8, 0.013, 0.054)
    b.put('gem', c.white, 0, 0.014, -2.4 + travel * 4.8, 0.3, 0.08, 0.56, 0, 0, 0, 'solid')
  }
  if (u > 1.23 && u < 1.88) {
    const flash = ease((u - 1.23) / 0.65)
    for (let i = 0; i < 8; i++) {
      b.push(0, 0, 0, (i * tau) / 8)
      b.line(c.white, 0, 0.75 + flash * 0.6, 0, 1.34 + flash * 0.13, 0.025, 0.105 * (1 - flash))
      b.pop()
    }
  }
  b.pop()
}

function fastening(b: Blocks, final: boolean, t: number) {
  const cord = final ? c.vermilion : c.saffron
  b.push(0, 0, 0, t * 0.69, 0.2 * Math.sin(t * 1.8))
  for (let i = 0; i < 3; i++) {
    b.push(0, 0, 0, (i * tau) / 3)
    b.put('hoop', c.black, 0, 0, 0.28, 0.58, 0.74, 1.23, 0, 1.42)
    b.put('hoop', cord, 0, 0.046, 0.28, 0.54, 0.71, 1.09, 0, 1.42, 0, 'solid')
    b.put('gem', c.paleGold, 0, 0.12, 0.55, 0.14, 0.14, 0.18, 0, 0, 0, 'solid')
    b.pop()
  }
  b.put('stone', c.black, 0, 0.06, 0, 0.59, 0.43, 0.59)
  b.put('gem', final ? c.vermilion : c.paleGold, 0, 0.225, 0, 0.37, 0.48, 0.37, 0, 0, 0, 'solid')
  b.pop()
}

function knots(b: Blocks, f: Frame, t: number) {
  if (f.phase === 'rain') return
  const final = f.phase === 'release'
  const drop = final ? ease(f.phaseTime / KNOT_LOWER_TIME) : 0
  const hover = 0.068 * Math.sin(t * 4)
  const target = f.knot?.at ?? FINAL_KNOT
  if (f.knot) {
    b.push(target.x, 0, target.z)
    diagram(b, t)
    b.put('disc', c.black, 0, 0.065, 0, 0.96, 1, 0.91, 0, 0, 0, 'shadow')
    if (!final) {
      b.push(0, 0.48 + hover, 0)
      fastening(b, false, t)
      b.pop()
    }
    b.pop()
  }
  if (f.phase === 'fight' && f.phaseTime < 0.81) {
    const u = clamp(f.phaseTime / 0.6)
    b.put('gem', c.verdigris, 0, 1.69 * (1 - u * u) + 0.1, LOOM.z + 1.1, 0.27 * (1 - u), 0.68, 0.27)
    if (u > 0.9) {
      const d = (f.phaseTime - 0.54) * 6
      b.put('ring', c.steam, 0, 0.06, LOOM.z + 1.1, d, 1, d)
    }
  }
  if (!final) return
  const z = mix(LOOM.z + 0.13, target.z, drop)
  const y = mix(1.76, 0.51, drop) + hover
  b.push(0, 1.89, LOOM.z + 0.13)
  const len = Math.hypot(z - LOOM.z - 0.13, y - 1.89)
  b.put(
    'box',
    c.vermilion,
    0,
    (y - 1.89) * 0.5,
    (z - LOOM.z - 0.13) * 0.5,
    0.075,
    0.075,
    len,
    0,
    Math.atan2(1.89 - y, z - LOOM.z - 0.13),
  )
  b.pop()
  b.push(target.x * drop, y, z, 0, 0.51 * (1 - drop), 0, 0.72 + drop * 0.54)
  fastening(b, true, t)
  b.pop()
}

function shutters(b: Blocks, f: Frame, t: number) {
  for (const { at, incoming, remaining, side } of f.shutters) {
    const yaw = side === 'north' ? 0 : side === 'west' ? Math.PI / 2 : -Math.PI / 2
    b.push(at.x, 0, at.z, yaw)
    b.put('plane', c.black, 0, 0.033, -0.7, 2.56, 1, 0.58, 0, 0, 0, 'shadow')
    if (incoming) {
      const wind = clamp(1 - remaining / SHUTTER_WARNING)
      for (let i = -3; i <= 3; i++) {
        const rattle = Math.sin(t * 62 + i)
        b.put('box', c.rust, 0.36 * i, 0.49 + rattle * 0.083, -0.963, 0.32, 0.99, 0.14)
        b.put('box', c.vermilion, 0.36 * i, 0.94 + rattle * 0.083, -0.88, 0.27, 0.083, 0.06, 0, 0, 0, 'solid')
      }
      // The lintel hides the upright slats from the south. Echo their
      // vibration on the copper sill, visible at all three entrances.
      for (let i = -3; i <= 3; i++) {
        const dz = 0.076 * Math.cos(i * 4 + t * 62)
        b.put('plane', i % 2 ? c.rust : c.vermilion, 0.365 * i, 0.044, -0.65 + dz, 0.301, 1, 0.51, 0, 0, 0, 'solid')
      }
      b.push(0, 0.046, 0.18, 0, 0, 0, 0.64 + 0.57 * wind)
      if (incoming === 'reel') {
        b.put('ring', c.black, 0, 0, 0, 1.48, 1, 1.82)
        for (let i = 0; i < 3; i++)
          b.line(c.black, 0, 0, 0.73 * Math.sin((i * tau) / 3), 0.87 * Math.cos((i * tau) / 3), 0, 0.15)
      } else if (incoming === 'tack') {
        b.put('disc', c.black, 0, 0, 0, 0.87, 1, 0.68)
        for (const s of [-1, 1]) b.line(c.black, 0, 0, 0.53 * s, 0.72, 0, 0.144)
      } else {
        b.put('plane', c.black, 0, 0, 0, 1.61, 1, 1.43)
        for (const s of [-1, 1]) b.put('plane', c.black, 0.51 * s, 0, 0.72, 0.62, 1, 0.61)
      }
      b.put('disc', c.vermilion, 0, 0.01, 0, 0.24, 1, 0.24, 0, 0, 0, 'solid')
      b.pop()
    }
    b.pop()
  }
}

export class Loft {
  private turn = 0
  private spin = 0
  private drift = 0

  reset() {
    this.turn = this.spin = this.drift = 0
  }

  draw(b: Blocks, room: RoomGroup, f: Frame, t: number, dt: number) {
    knots(b, f, t)
    shutters(b, f, t)
    const { x, z } = f.cup.at
    if (!f.cup.used && f.phase !== 'rain') {
      const shimmer = 0.5 + 0.5 * Math.cos(t * 4)
      const h = 0.96 + 0.17 * shimmer
      b.halo(c.verdigris, x, h, z, 1.55)
      b.put('gem', c.steam, x + 0.19, h + 0.11, z, 0.25 * shimmer, 0.067, 0.058, 0, 0, 0, 'solid')
      b.put('gem', c.white, x + 0.19, h + 0.11, z, 0.053, 0.43 * shimmer, 0.054, 0, 0, 0, 'solid')
      b.put('gem', c.verdigris, x, h, z, 0.34, 0.55, 0.34, t, 0, 0, 'solid')
      b.put('gem', c.steam, x - 0.075, h + 0.03, z + 0.045, 0.1, 0.27, 0.1, t, 0, 0, 'solid')
      b.put('disc', c.verdigris, x, 0.48, z, 0.84, 1, 0.84, 0, 0, 0, 'aura')
      b.put('ring', c.steam, x, 0.045, z, 1.37 + shimmer * 0.28, 1, 1.37 + shimmer * 0.28, 0, 0, 0, 'ghost')
    }
    const wheel = WHEEL.at
    const turning = f.phase === 'quiet' || f.phase === 'fight'
    if (turning) this.turn += dt * 0.29
    room.wheel.rotation.y = this.turn
    const close = f.actors.some(
      (a) => (a.pose === 'move' || a.pose === 'dash') && Math.hypot(a.pos.x - wheel.x, a.pos.z - wheel.z) < 3.4,
    )
    this.spin = close ? 1 : Math.max(0, this.spin - dt * 0.95)
    this.drift += dt * this.spin * 1.8
    for (let i = 0; i < 25; i++) {
      const radius = 1.74 + noise(i) * 0.41
      const a = i * 2.4 + this.turn * 0.74 + this.drift * (0.8 + noise(i + 13) * 0.51)
      const flutter = Math.sin(t * 6 + i * 4)
      b.put(
        'gem',
        i % 4 ? c.peach : c.chalk,
        wheel.x + radius * Math.sin(a),
        0.11 + this.spin * (0.32 + 0.25 * flutter),
        wheel.z + radius * Math.cos(a),
        0.13,
        0.076,
        0.28,
        a + i,
        flutter * 0.42,
      )
    }
    // Raking key casts east and slightly south.
    b.put('plane', c.black, BED.at.x + 0.44, 0.029, BED.at.z + 0.21, BED.width, 1, BED.depth, 0, 0, 0, 'shadow')
    b.put('disc', c.black, wheel.x + 0.56, 0.036, wheel.z + 0.25, 3.8, 1, 3.56, 0, 0, 0, 'shadow')
    // Pale strakes of mist behind the hanging roots.
    for (let i = 0; i < 96; i++) {
      const x = ((noise(i) * 48 + t * 0.66) % 48) - 24
      const z = noise(i + 136) * 29 - 24
      if (Math.abs(x) < 12 && z > -17 && z < 1) continue
      b.put('gem', c.chalk, x, -8.5, z, 0.81 + noise(i + 45) * 4, 0.055, 0.079, 0.017, 0, 0, 'aura')
    }
    for (let i = 0; i < 46; i++) {
      const a = noise(i + 123)
      const px = ((a * 33 + t * 0.45) % 33) - 16.5
      const pz = noise(i) * 21 - 10 + 0.57 * Math.sin(i + t)
      b.put('gem', c.chalk, px, 0.83 + Math.sin(i + t) * 0.5, pz, 0.037, 0.12, 0.063, t + i, 0, i + t, 'ghost')
    }
  }
}
