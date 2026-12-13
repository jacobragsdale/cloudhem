import { BED, FINAL_KNOT, KNOT_LOWER_TIME, LOOM, SHUTTER_WARNING, WHEEL, type Frame, type RoomGroup } from '../shared'
import { Blocks, bearing, distance, clamp, ease, mix, noise, pitch, tau } from './blocks'
import { ink as c } from './print'

function diagram(b: Blocks, t: number) {
  const u = t % 2.65
  const travel = ease((u - 0.25) / 0.73)
  b.push(0, 0.073, 0, 2.16)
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
  const cord = final ? c.violet : c.saffron
  b.halo(cord, 0, 0.09, 0, 1.84 + 0.24 * Math.cos(t * 4))
  b.push(0, 0, 0, t * 0.69, 0.2 * Math.sin(t * 1.8))
  for (let i = 0; i < 3; i++) {
    b.push(0, 0, 0, (i * tau) / 3)
    b.put('hoop', c.black, 0, 0, 0.28, 0.58, 0.74, 1.23, 0, 1.42)
    b.put('hoop', cord, 0, 0.046, 0.28, 0.54, 0.71, 1.09, 0, 1.42, 0, 'solid')
    b.put('gem', c.paleGold, 0, 0.12, 0.55, 0.14, 0.14, 0.18, 0, 0, 0, 'solid')
    b.pop()
  }
  b.put('stone', c.black, 0, 0.06, 0, 0.59, 0.43, 0.59)
  b.put('gem', final ? c.cyan : c.paleGold, 0, 0.225, 0, 0.37, 0.48, 0.37, 0, 0, 0, 'solid')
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
      // Keep the lowest loop clear of the boy's hair on the landing.
      b.halo(c.saffron, 0, 0.14, 0, 1.28)
      b.push(0, 1.04 + hover, 0)
      fastening(b, false, t)
      b.pop()
    }
    b.pop()
  }
  if (f.phase === 'fight' && f.phaseTime < 0.81) {
    const u = clamp(f.phaseTime / 0.6)
    b.put('gem', c.cyan, 0, 1.69 * (1 - u * u) + 0.1, LOOM.z + 1.1, 0.27 * (1 - u), 0.68, 0.27)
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
    c.violet,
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
        b.put('box', c.night, 0.36 * i, 0.49 + rattle * 0.083, -0.963, 0.32, 0.99, 0.14)
        b.put('box', c.vermilion, 0.36 * i, 0.94 + rattle * 0.083, -0.88, 0.27, 0.083, 0.06, 0, 0, 0, 'solid')
      }
      // The lintel hides the upright slats from the south. Echo their
      // vibration on the copper sill, visible at all three entrances.
      for (let i = -3; i <= 3; i++) {
        const dz = 0.076 * Math.cos(i * 4 + t * 62)
        b.put('plane', i % 2 ? c.night : c.vermilion, 0.365 * i, 0.044, -0.65 + dz, 0.301, 1, 0.51, 0, 0, 0, 'solid')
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

// A suspended seal and two runs of crossed silk. Each stitch pulls free
// from the centre outward before its loose end blows back into the storm.
function canopy(b: Blocks, f: Frame, time: number) {
  const rain = f.phase === 'rain' ? f.phaseTime : 0
  if (rain > 1.22) return
  const part = ease(rain / 0.74)
  const drop = ease(rain / 0.47)
  // Trace the inner bevel of the two arcs. Their emissive edge fades
  // as the stone separates and the water drops through the gap.
  b.push(LOOM.x, 3.22, LOOM.z + 0.17, 0, -pitch)
  for (const side of [-1, 1]) {
    for (let i = -7; i <= 7; i++) {
      const a = i * 0.16
      const glint = 0.5 + 0.5 * Math.sin(time * 3 + i * 0.63)
      b.put(
        'box',
        glint > 0.88 ? c.paleGold : c.saffron,
        side * (1.4 * Math.cos(a) + part * 1.12),
        1.4 * Math.sin(a),
        0,
        (0.036 + glint * 0.032) * (1 - part),
        0.227,
        0.046,
        0,
        0,
        side * a,
        'solid',
      )
    }
  }
  b.pop()
  if (drop < 1) {
    const y = 3.36 - drop * 3.19
    b.halo(c.cyan, 0, y, LOOM.z + 0.42, 2.12 + 0.2 * Math.sin(time * 3))
    b.put('gem', c.cyan, 0, y, LOOM.z + 0.42, 0.42, 1.41, 0.32, 0, -pitch, 0, 'solid')
    b.put('gem', c.white, 0, y + 0.146, LOOM.z + 0.528, 0.126, 0.94, 0.154, 0, -pitch, 0, 'solid')
  }
  // Match the projected crosses on the sagging front of the canopy.
  // Taking over the whole strand at release keeps each loose end alive
  // after World removes the storm mantle.
  for (let i = 1; i <= 4; i++) {
    const pull = ease((rain - 0.141 * i) / 0.62)
    if (pull === 1) continue
    for (const side of [-1, 1]) {
      const x = side * (0.78 * i + pull * 1.7)
      const y = 1.96 + i * i * 0.041 + pull * 0.87
      const glow = 0.5 + 0.5 * Math.sin(time * 2.6 - i * 1.21)
      b.halo(c.violet, x, y, LOOM.z + 0.32, (1.16 + glow * 0.76) * (1 - pull))
      b.push(x, y, LOOM.z + 0.32, 0, -pitch, side * pull * 1.42, 1 - pull)
      for (const cross of [-1, 1]) {
        b.put(
          'box',
          glow > 0.82 ? c.iris : c.violet,
          cross * pull * 0.37,
          0,
          0,
          0.062,
          0.69,
          0.052,
          0,
          0,
          cross * (0.77 + pull * 0.43),
          'solid',
        )
      }
      b.put('gem', c.iris, 0, -0.36, 0, 0.065, 0.149, 0.057, 0, 0, 0, 'solid')
      b.pop()
    }
  }
}

// Moving glints originate on the supplied paths, even if World changes
// a joint or adds a branch. Leave most of each dry groove unlit.
function conduits(b: Blocks, room: RoomGroup, f: Frame, t: number) {
  if (f.phase === 'rain') return
  const quiet = f.phase !== 'fight'
  for (const path of room.gutters) {
    let passed = 0
    for (let i = 1; i < path.length; i++) {
      const a = path[i - 1]!,
        end = path[i]!
      const len = distance(a, end)
      if (!len) continue
      const angle = bearing(a, end)
      for (let j = 0; j < len; j += 0.53) {
        const u = j / len
        const x = mix(a.x, end.x, u),
          z = mix(a.z, end.z, u)
        const phase = (passed + j) * 0.84 - t * 1.74
        const pulse = Math.max(0, Math.cos(phase)) ** 6
        if (pulse < 0.025 && j > 0) continue
        const h = mix(a.y, end.y, u) + 0.018
        b.put(
          'gem',
          quiet && pulse > 0.6 ? c.violet : c.dusk,
          x,
          h,
          z,
          0.103,
          0.027,
          0.12 + 0.34 * pulse,
          angle,
          0,
          0,
          'solid',
        )
        if (quiet) b.halo(c.dusk, x, h + 0.035, z, 1.1 * pulse)
      }
      passed += len
    }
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
    canopy(b, f, t)
    conduits(b, room, f, t)
    knots(b, f, t)
    shutters(b, f, t)
    const { x, z } = f.cup.at
    if (!f.cup.used && f.phase !== 'rain') {
      const shimmer = 0.5 + 0.5 * Math.cos(t * 4)
      const h = 1.32 + 0.19 * shimmer
      b.halo(c.cyan, x, h, z, 1.94)
      b.halo(c.cyan, x, 0.52, z, 2.48)
      b.put('gem', c.steam, x + 0.19, h + 0.11, z, 0.25 * shimmer, 0.067, 0.058, 0, 0, 0, 'solid')
      b.put('gem', c.white, x + 0.19, h + 0.11, z, 0.053, 0.43 * shimmer, 0.054, 0, 0, 0, 'solid')
      b.put('gem', c.cyan, x, h, z, 0.39, 0.62, 0.34, 0, -pitch, 0, 'solid')
      b.put('gem', c.steam, x - 0.045, h + 0.16, z + 0.11, 0.1, 0.36, 0.1, 0, -pitch, 0, 'solid')
      b.put('disc', c.cyan, x, 0.48, z, 0.84, 1, 0.84, 0, 0, 0, 'aura')
      b.put('ring', c.steam, x, 0.045, z, 1.37 + shimmer * 0.28, 1, 1.37 + shimmer * 0.28, 0, 0, 0, 'ghost')
    }
    const wheel = WHEEL.at
    const turning = f.phase === 'quiet' || f.phase === 'fight'
    if (turning) this.turn += dt * 0.29
    room.wheel.rotation.y = this.turn
    // Catch the centre of the chart and four compass points in starlight.
    b.push(wheel.x, 0, wheel.z, this.turn)
    b.halo(c.cyan, 0, 0.82, 0, 1.42)
    for (let i = 0; i < 4; i++) {
      b.push(0, 0, 0, i * tau / 4)
      b.put('gem', c.iris, 0, 0.56, 0.78, 0.076, 0.07, 0.32, 0, 0, 0, 'solid')
      b.put('gem', c.white, 0, 0.57, 0.78, 0.17, 0.055, 0.052, 0, 0, 0, 'solid')
      b.pop()
    }
    b.pop()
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
        i % 4 ? c.violet : c.verdigris,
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
    // Satellites follow the astrolabe, settling with the wheel on release.
    for (let i = 0; i < 8; i++) {
      const a = this.turn + (i * tau) / 8
      const x = wheel.x + Math.sin(a) * 1.29,
        z = wheel.z + Math.cos(a) * 1.29
      b.put('gem', i % 2 ? c.violet : c.iris, x, 1.19, z, 0.112, 0.184, 0.112, a, 0, 0, 'solid')
      b.halo(c.violet, x, 1.19, z, 0.79)
    }
    // Spores collect around the shrine, well away from the open lanes.
    for (let i = 0; i < 28; i++) {
      const a = noise(i) * tau + 0.17 * t
      const x = BED.at.x + Math.cos(a) * 1.39
      const z = BED.at.z + Math.sin(a) * 2.82
      const y = 1.11 + 0.68 * noise(i + 10) + 0.26 * Math.cos(i + t)
      const glow = 0.5 + 0.5 * Math.cos(i + t * 2)
      b.put('gem', c.verdigris, x, y, z, 0.064 * glow, 0.132 * glow, 0.064 * glow, t, 0, 0, 'solid')
      b.halo(c.verdigris, x, y, z, 0.56 * glow)
    }
    // Raking key casts east and slightly south.
    b.put('plane', c.black, BED.at.x + 0.44, 0.029, BED.at.z + 0.21, BED.width, 1, BED.depth, 0, 0, 0, 'shadow')
    b.put('disc', c.black, wheel.x + 0.56, 0.036, wheel.z + 0.25, 3.8, 1, 3.56, 0, 0, 0, 'shadow')
    // Pale strakes of mist behind the hanging roots.
    for (let i = 0; i < 96; i++) {
      const x = ((noise(i) * 48 + t * 0.66) % 48) - 24
      const z = noise(i + 136) * 29 - 24
      if (Math.abs(x) < 12 && z > -17 && z < 1) continue
      b.put('gem', c.iris, x, -8.5, z, 0.81 + noise(i + 45) * 4, 0.055, 0.079, 0.017, 0, 0, 'aura')
    }
    for (let i = 0; i < 46; i++) {
      const a = noise(i + 123)
      const px = ((a * 33 + t * 0.45) % 33) - 16.5
      const pz = noise(i) * 21 - 10 + 0.57 * Math.sin(i + t)
      b.put(
        'gem',
        i % 3 ? c.violet : c.verdigris,
        px,
        0.83 + Math.sin(i + t) * 0.5,
        pz,
        0.037,
        0.12,
        0.063,
        t + i,
        0,
        i + t,
        'ghost',
      )
    }
  }
}
