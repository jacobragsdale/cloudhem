import { DASH_COOLDOWN, TAILOR_HP, type Actor } from '../shared'
import { Blocks, clamp, ease, mix, pitch, tau } from './blocks'
import { ink as c } from './print'

function thimble(b: Blocks, player: Actor, t: number, flash: boolean) {
  const china = flash ? c.peach : c.white
  b.put('drum', c.black, 0, 0, 0, 1.36, 0.11, 1.3)
  b.put('skirt', china, 0, 0.075, 0, 1.33, 0.11, 1.27)
  b.put('skirt', c.rust, 0, 0.15, 0, 1, 0.165, 0.98)
  b.put('skirt', china, 0, 0.28, 0, 0.98, 0.37, 0.97)
  for (let i = 0; i < 12; i++) {
    const a = (i * tau) / 12
    b.put('stone', c.slate, 0.394 * Math.sin(a), 0.265, 0.39 * Math.cos(a), 0.098, 0.095, 0.065, a)
  }
  b.put('drum', c.black, 0, 0.47, 0, 0.62, 0.07, 0.62)
  b.put('drum', c.ochre, 0, 0.55, 0, 0.37, 0.12, 0.37)
  const fill = clamp(1 - player.dashCooldown / DASH_COOLDOWN)
  const ready = fill === 1
  b.put('drum', ready ? c.paleGold : c.slate, 0, 0.61, 0, 0.42, 0.07, 0.42, 0, 0, 0, 'solid')
  b.put('drum', c.black, 0, 0.65, 0, 0.135, 0.023, 0.135)
  for (let i = 0; i < 12 * fill; i++) {
    const a = (-i * tau) / 12
    b.put('box', c.paleGold, 0.226 * Math.sin(a), 0.636, 0.226 * Math.cos(a), 0.125, 0.05, 0.087, a, 0, 0, 'solid')
  }
  if (ready) {
    const glow = 0.72 + 0.07 * Math.sin(t * 5)
    b.halo(c.saffron, 0, 0.71, 0, glow * 1.65)
    b.put('gem', c.white, -0.17, 0.68, 0, 0.08, 0.2, 0.09, 0, 0, 0, 'solid')
  }
}

function needle(b: Blocks, p: Actor, age: number) {
  const sweep = p.pose === 'swing'
  const thrust = p.pose === 'thrust'
  const sign = p.combo === 2 ? -1 : 1
  const swing = ease((age - 0.012) / 0.091)
  const extend = ease(age / 0.08) * (1 - ease((age - 0.13) / 0.18))
  const angle = sweep ? sign * mix(-1.47, 1.52, swing) : thrust ? -0.1 : -1.39
  const reach = thrust ? extend * 0.55 : sweep ? 0.36 : 0
  b.push(
    sweep ? 0 : thrust ? 0.18 : 0.09,
    sweep || thrust ? 0.71 : 0.88,
    thrust ? 0.04 : 0.16,
    angle,
    sweep ? 0.14 - 0.27 * swing : thrust ? 0 : -0.23,
  )
  b.put('stone', c.black, 0, 0, reach, 0.3, 0.31, 0.31)
  b.put('drum', c.black, 0, 0, reach + 0.52, 0.122, 1.68, 0.122, 0, Math.PI / 2)
  b.put('thorn', c.black, 0, 0, reach + 1.52, 0.125, 0.4, 0.125, 0, Math.PI / 2)
  b.put('box', c.chalk, -0.022, 0.046, reach + 0.83, 0.026, 0.012, 0.65)
  b.put('hoop', c.black, 0, 0, reach - 0.4, 0.24, 0.27, 0.33, 0, Math.PI / 2)
  b.put('box', c.saffron, 0, 0, reach - 0.48, 0.17, 0.06, 0.075)
  b.pop()
  if (thrust) {
    b.put('gem', c.paleGold, 0, 0.72, 1.35, 0.25 * extend, 0.09, 2.46, 0, 0, 0, 'solid')
    b.put('gem', c.white, 0, 0.76, 1.4, 0.09 * extend, 0.12, 2.7, 0, 0, 0, 'solid')
  }
  if (!sweep) return
  // Two tapering brush strokes follow the needle tip through the contact frame.
  for (let i = 0; i < 20; i++) {
    const u = i / 20
    if (u > swing) break
    const a = sign * mix(-1.47, 1.52, swing - u)
    const w = (1 - u) * (1 - ease((age - 0.09) / 0.09))
    b.put(
      'box',
      c.white,
      Math.sin(a) * 1.94,
      0.54 + 0.34 * swing,
      Math.cos(a) * 1.94,
      0.314,
      0.052,
      0.21 * w,
      a,
      0,
      0,
      'solid',
    )
    b.put(
      'box',
      c.paleGold,
      Math.sin(a) * 1.68,
      0.52 + 0.31 * swing,
      Math.cos(a) * 1.68,
      0.26,
      0.03,
      0.1 * w,
      a,
      0,
      0,
      'solid',
    )
  }
}

export function tailor(b: Blocks, p: Actor, yaw: number, age: number, time: number, hit: number) {
  const down = p.pose === 'fall' || p.hp === 0
  const fall = down ? ease(age / 0.38) : 0
  const dash = p.pose === 'dash'
  const snap = p.pose === 'snap' ? Math.sin(clamp(age / 0.14) * Math.PI) : 0
  const run = p.pose === 'move'
  const step = run ? Math.sin(age * 21) : 0
  const bob = run ? 0.09 * Math.abs(step) : 0.028 * Math.sin(time * 4)
  const blink = hit > 0 || (!down && p.invulnerable > 0 && Math.sin(p.invulnerable * 56) > 0.35)
  const coat = blink ? c.chalk : c.saffron
  b.push(
    0,
    0.34 + bob - fall * 0.18,
    0,
    yaw,
    fall * 1.3 + (dash ? 0.72 : run ? 0.21 : 0) - hit * 0.26,
    -0.09 * step + 0.32 * snap,
  )
  for (const s of [-1, 1]) {
    b.put(
      'stone',
      c.black,
      s * 0.235,
      -0.18 + 0.11 * Math.max(0, step * s),
      0.08 + step * s * 0.25,
      0.32,
      0.34,
      0.53,
      0,
      step * 0.5 * s,
    )
    b.put('stone', coat, s * 0.48, 0.33, 0.05, 0.41, 0.48, 0.47, 0, -s * step)
    b.put('stone', c.black, s * (0.54 + 0.3 * snap), 0.27 + 0.53 * snap, 0.22 - s * step * 0.18, 0.25, 0.27, 0.25)
  }
  b.put('skirt', c.black, 0, 0.16, -0.07, 1.49, 0.55, 1.45)
  b.put('skirt', coat, 0, 0.27, -0.07, 1.48, 0.66, 1.45)
  b.put('skirt', c.ochre, 0, 0.5, -0.05, 1.15, 0.24, 1.14)
  b.put('skirt', coat, 0, 0.58, -0.05, 1.19, 0.28, 1.18)
  b.put('stone', c.black, 0, 0.73, 0.08, 0.84, 0.75, 0.86)
  for (const s of [-1, 1]) {
    b.put('box', c.paleGold, s * 0.138, 0.72, 0.45, 0.07, 0.19, 0.06, 0, 0, 0, 'solid')
  }
  // Wind-blown split tie.
  for (const s of [-1, 1]) {
    b.put(
      'gem',
      s === 1 ? c.rust : c.peach,
      -0.49,
      0.71,
      -0.67,
      0.2,
      0.085,
      dash ? 2 : 1.05,
      0.46 + s * 0.22,
      0.21 * Math.sin(time * 6 + s),
    )
  }
  needle(b, p, age)
  b.push(0, 0.89, dash ? 0.13 : -0.055, 0, 0.14 + snap * 0.31, 0.08 * Math.sin(time * 3))
  thimble(b, p, time, blink)
  b.pop()
  b.pop()

  if (down) return
  // Cheat the back panel towards the camera. Its curved row of pearl
  // buttons stays readable even when the wearer passes behind the Press.
  b.push(0, 1.32 + bob, 1.183, 0, -pitch, -0.08 * step)
  for (let i = 0; i < TAILOR_HP; i++) {
    const x = (i - 2) * 0.222
    const y = 0.54 * x * x
    b.put('drum', c.black, x, y, 0, 0.248, 0.048, 0.248, 0, Math.PI / 2, 0, 'flare')
    b.put('drum', i < p.hp ? c.white : c.slate, x, y, 0.035, 0.17, 0.026, 0.17, 0, Math.PI / 2, 0, 'flare')
  }
  b.pop()
}
