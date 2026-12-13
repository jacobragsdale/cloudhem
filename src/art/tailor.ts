import { DASH_COOLDOWN, TAILOR_HP, type Actor } from '../shared'
import { Blocks, clamp, ease, mix, pitch, tau } from './blocks'
import { ink as c } from './print'

// Each link follows the previous one's shortest turn. The last link takes
// about a fifth of a second to catch up, even if a dash reverses direction.
export class Scarf {
  private links = new Float32Array(9)
  private fresh = true

  reset() {
    this.fresh = true
  }

  draw(b: Blocks, yaw: number, time: number, dt: number, speed: number) {
    if (this.fresh) this.links.fill(yaw)
    this.fresh = false
    let x = 0.29,
      y = 1.14,
      z = -0.12
    let target = yaw
    for (let i = 0; i < this.links.length; i++) {
      const u = i / this.links.length
      const prev = this.links[i]!
      const delta = target - prev
      target = prev + Math.atan2(Math.sin(delta), Math.cos(delta)) * (1 - Math.exp(-32 * dt))
      this.links[i] = target
      const a = target - yaw - 0.57 + 0.26 * Math.sin(5 * time - 6 * u)
      const lift = 0.3 * Math.cos(7 * time - 8 * u) + speed * 0.13 - 0.26
      const length = 0.166 + speed * 0.048
      const dx = -Math.sin(a) * length,
        dz = -Math.cos(a) * length,
        dy = lift * length
      const w = 0.215 - 0.11 * u ** 3
      b.put(
        'box',
        i === 7 ? c.paleGold : c.saffron,
        x + dx / 2,
        y + dy / 2,
        z + dz / 2,
        w,
        0.043,
        length * 1.22,
        a,
        Math.atan(lift),
        0.4 * Math.sin(u * 8 - time * 4),
        'solid',
      )
      x += dx
      y += dy
      z += dz
    }
  }
}

function head(b: Blocks, t: number, glance: number, turn: number) {
  b.push(0, 1.63, 0.045, glance * 0.36 - turn, -0.53 - 0.31 * glance - 0.15 * turn, 0.06 * Math.sin(t * 3))
  b.put('stone', c.peach, 0, -0.04, 0.07, 0.9, 0.85, 0.83)
  for (const s of [-1, 1]) {
    b.put('stone', c.peach, s * 0.388, -0.06, 0.015, 0.19, 0.26, 0.19)
    b.put('box', c.black, s * 0.146, -0.06, 0.414, 0.069, 0.145, 0.026, 0.3 * s, 0, 0, 'solid')
    b.put('box', c.white, s * 0.146, -0.022, 0.43, 0.035, 0.04, 0.012, 0, 0, 0, 'solid')
    b.put('gem', c.night, s * 0.344, 0.05, 0.22, 0.19, 0.5, 0.21, 0, 0.26)
  }
  b.put('stone', c.black, 0, 0.107, -0.093, 1, 0.87, 0.94)
  b.put('stone', c.night, -0.02, 0.23, -0.053, 1.03, 0.65, 0.95)
  // Swept locks with a thin, moon-facing bevel and an asymmetric fringe.
  for (let i = -1; i <= 1; i++) {
    const y = 0.414 - 0.115 * i * i
    b.push(0.268 * i, y, -0.08, -0.48 + i * 0.29, 0.32 + 0.04 * Math.sin(t * 5 + i))
    b.put('thorn', c.black, 0, 0, -0.09, 0.485, 1.04, 0.43, 0, -Math.PI / 2)
    b.put('gem', c.dusk, -0.04, 0.119, -0.18, 0.29, 0.136, 0.82, 0, 0.02)
    b.put('gem', c.violet, -0.079, 0.18, -0.16, 0.097, 0.046, 0.65)
    b.pop()
  }
  b.put('thorn', c.night, -0.058, 0.193, 0.37, 0.39, 0.56, 0.24, 0, Math.PI - 0.33, -0.6)
  b.put('gem', c.dusk, 0.14, 0.31, 0.37, 0.36, 0.095, 0.11, 0.3, 0, -0.4)
  b.pop()
}

function needle(b: Blocks, p: Actor, age: number, step: number, snap: number) {
  const sweep = p.pose === 'swing'
  const thrust = p.pose === 'thrust'
  const sign = p.combo === 2 ? -1 : 1
  const swing = ease((age - 0.005) / 0.095)
  const extend = ease(age / 0.08) * (1 - ease((age - 0.13) / 0.17))
  const angle = sweep ? sign * mix(-1.34, 1.34, swing) : thrust ? 0.09 : -0.92 - 0.27 * step - 0.68 * snap
  const x = sweep ? 0.4 * Math.sin(angle) : thrust ? -0.2 : -0.47
  const z = sweep ? 0.4 * Math.cos(angle) : thrust ? 0.28 + 0.24 * extend : 0.25 - 0.15 * step
  b.push(x, 0.82 + 0.45 * snap, z, angle, sweep ? 0.14 - 0.27 * swing : thrust ? 0 : -0.14)
  b.put('stone', c.night, 0, 0, 0, 0.265, 0.274, 0.29)
  b.put('drum', c.bronze, 0, 0, 0.04, 0.078, 0.41, 0.078, 0, Math.PI / 2)
  // The eye is an actual hole through a gold torus, beyond the glove.
  b.put('hoop', c.saffron, 0, 0, 0.36, 0.239, 0.385, 0.43, 0, Math.PI / 2, 0, 'solid')
  b.put('hoop', c.paleGold, 0, 0.016, 0.36, 0.215, 0.36, 0.32, 0, Math.PI / 2, 0, 'solid')
  b.put('thorn', c.saffron, 0, 0, 1.015, 0.146, 1.11, 0.114, 0, Math.PI / 2, 0, 'solid')
  b.put('thorn', c.white, -0.018, 0.027, 1.047, 0.055, 1.16, 0.057, 0, Math.PI / 2, 0, 'solid')
  b.put('gem', c.paleGold, 0, 0.025, 1.39, 0.235, 0.08, 0.063, 0, 0, 0, 'solid')
  b.pop()
  if (thrust) {
    b.put('gem', c.paleGold, 0, 0.8, 1.35, 0.25 * extend, 0.09, 2.46, 0, 0, 0, 'solid')
    b.put('gem', c.white, 0, 0.84, 1.4, 0.09 * extend, 0.12, 2.7, 0, 0, 0, 'solid')
  }
  if (!sweep) return
  for (let i = 0; i < 20; i++) {
    const u = i / 20
    if (u > swing) break
    const a = sign * mix(-1.34, 1.34, swing - u)
    const w = (1 - u) * (1 - ease((age - 0.09) / 0.06))
    b.put(
      'box',
      c.white,
      Math.sin(a) * 1.94,
      0.62 + 0.34 * swing,
      Math.cos(a) * 1.94,
      0.28,
      0.04,
      0.14 * w,
      a,
      0,
      0,
      'solid',
    )
    b.put(
      'box',
      c.saffron,
      Math.sin(a) * 1.77,
      0.59 + 0.31 * swing,
      Math.cos(a) * 1.77,
      0.25,
      0.03,
      0.085 * w,
      a,
      0,
      0,
      'solid',
    )
  }
}

// Project the centre seam towards the viewer, without foreshortening it
// into a single light on turns. Draw sockets and their facets in one batch,
// after the silk, so even a thrust behind a Press leaves the count intact.
function jewels(b: Blocks, p: Actor, yaw: number, bob: number, step: number, heal: number) {
  const side = Math.sin(yaw)
  const front = Math.max(0, Math.cos(yaw))
  const lower = front * (p.pose === 'dash' ? 0.41 : p.pose === 'move' ? 0.29 : 0.14)
  b.push(-0.17 * side, 0.91 + bob, 0.44 + lower, 0, -pitch, -0.36 * side - 0.11 * step)
  for (let i = 0; i < TAILOR_HP; i++) {
    const y = (2 - i) * 0.187
    const live = i < p.hp
    const pulse = i === p.hp - 1 ? heal : 0
    b.put('badge', c.black, 0, y, 0, 0.193, 0.193, 1, 0, 0, Math.PI / 4, 'jewel')
    b.put('badge', live ? c.verdigris : c.slate, 0, y, 0, 0.118, 0.118, 1, 0, 0, Math.PI / 4, 'jewel')
    if (live) {
      b.put(
        'badge',
        c.steam,
        -0.012,
        y + 0.012,
        0,
        0.051 + 0.035 * pulse,
        0.051 + 0.035 * pulse,
        1,
        0,
        0,
        Math.PI / 4,
        'jewel',
      )
      if (pulse) b.put('badge', c.verdigris, 0, y, 0, 0.52 * pulse, 0.022, 1, 0, 0, 0, 'jewel')
    }
  }
  b.pop()
  // The shoulder clasp is round, hollow and separate from the cape seam.
  const fill = clamp(1 - p.dashCooldown / DASH_COOLDOWN)
  b.push(-0.47 - 0.055 * side, 1.08 + bob, 0.08 - 0.084 * side + lower, 0, -pitch)
  for (let i = 0; i < 18; i++) {
    if (i % 9 === 0) continue
    const a = (tau * i) / 18
    const x = 0.13 * Math.sin(a),
      y = 0.13 * Math.cos(a)
    b.put('badge', c.black, x, y, 0, 0.057, 0.098, 1, 0, 0, -a, 'jewel')
    b.put('badge', i / 18 <= fill ? c.saffron : c.slate, x, y, 0, 0.049, 0.051, 1, 0, 0, -a, 'jewel')
  }
  b.pop()
}

export function tailor(
  b: Blocks,
  p: Actor,
  yaw: number,
  age: number,
  time: number,
  hit: number,
  scarf = new Scarf(),
  dt = 0,
  heal = 0,
) {
  const down = p.pose === 'fall' || p.hp === 0
  const fall = down ? ease(age / 0.38) : 0
  const dash = p.pose === 'dash'
  const snap = p.pose === 'snap' ? Math.sin(clamp(age / 0.14) * Math.PI) : 0
  const run = p.pose === 'move'
  const step = run ? Math.sin(age * 21) : 0
  const bob = run ? 0.085 * Math.abs(step) : 0.028 * Math.sin(time * 4)
  const blink = hit > 0 || (!down && p.invulnerable > 0 && Math.sin(p.invulnerable * 56) > 0.35)
  const coat = blink ? c.chalk : c.cobalt
  const speed = dash ? 2 : run ? 1 : 0
  b.push(0, 0.27, 0, yaw, fall * 1.41)
  for (const s of [-1, 1]) {
    const stride = s * step
    const lift = run ? 0.21 * Math.max(0, s * Math.cos(age * 21)) : 0
    const stance = p.pose === 'idle' ? -0.13 - 0.15 * s : 0.036
    b.push(s * 0.254, -0.1 + lift, stance + 0.35 * stride, 0, 0.36 * stride)
    b.put('stone', c.night, 0, 0.28, -0.056, 0.263, 0.53, 0.28)
    b.put('box', c.black, 0, -0.055, 0.04, 0.31, 0.175, 0.47)
    b.put('stone', c.slate, 0, 0.04, 0.07, 0.354, 0.34, 0.51)
    b.put('drum', c.bronze, 0, 0.14, -0.045, 0.326, 0.081, 0.32)
    b.pop()
  }
  // Follow the idle glance with a small turn of the shoulders.
  const idle = p.pose === 'idle'
  const look = idle ? ease(-Math.cos(yaw)) * (0.5 + 0.5 * Math.cos(time * 1.1)) : 0
  const twist = -0.32 * look
  b.push(0, bob - 0.27, 0, twist, (dash ? 0.37 : run ? 0.135 : 0) - hit * 0.26, -0.078 * step + 0.26 * snap)
  b.put('skirt', coat, 0, 0.57, 0, 0.84, 0.43, 0.64)
  b.put('stone', coat, 0, 0.94, 0, 0.81, 0.795, 0.62)
  b.put('drum', c.black, 0, 0.74, 0, 0.716, 0.145, 0.58)
  b.put('box', c.saffron, 0, 0.74, 0.293, 0.186, 0.14, 0.06)
  for (const s of [-1, 1]) {
    b.put('stone', coat, s * 0.398, 1, 0.04, 0.314, 0.47, 0.38, 0, -0.57 * s * step)
    b.push(0.228 * s, 0.9, -0.346, -0.18 * s, 0.34 + 0.19 * speed, s * 0.13)
    b.put('box', c.cobalt, 0, 0, 0, 0.384, 0.68, 0.098)
    b.put('box', c.saffron, 0, -0.34, 0, 0.4, 0.079, 0.122, 0, 0, 0, 'solid')
    b.pop()
  }
  b.put('stone', c.night, 0.44, 0.82 + 0.48 * snap, 0.21 + 0.25 * step, 0.245, 0.27, 0.27)
  needle(b, p, age, step, snap)
  b.put('drum', c.saffron, 0, 1.205, 0, 0.841, 0.169, 0.762, 0, 0, -0.09, 'solid')
  scarf.draw(b, yaw + twist, time, dt, speed)
  const glance = idle ? ease(age - 0.4) * (0.55 + 0.45 * Math.cos(time * 1.7)) : 0
  head(b, time, glance, 1.46 * look)
  b.pop()
  b.pop()
  if (!down) jewels(b, p, yaw, bob, step, heal)
}
