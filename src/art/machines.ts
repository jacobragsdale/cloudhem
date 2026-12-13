import type { Actor } from '../shared'
import { Blocks, clamp, ease, tau } from './blocks'
import { ink as c } from './print'

function tack(b: Blocks, a: Actor, age: number, wind: number, armor: string) {
  const skate = a.pose === 'charge'
  const jam = a.pose === 'recover' ? 1 - ease((age - 0.42) / 0.18) : 0
  const step = a.pose === 'move' ? Math.sin(age * 22) : 0
  const fold = skate ? 1 : ease(wind)
  const h = 0.73 - fold * 0.31 - jam * 0.14 + 0.07 * Math.abs(step)
  b.push(0, h, -fold * 0.21, 0, 0.15 + jam * 0.91, jam * 0.09 * Math.sin(age * 48))
  for (const s of [-1, 1]) {
    b.push(s * 0.24, -0.03, 0, s * (0.44 + fold * 0.48), s * step * 0.37, s * (0.77 + fold * 0.54))
    b.put('thorn', c.black, 0, -0.39, 0.06, 0.39, 1.36, 0.54, 0, Math.PI - 0.14)
    b.put('thorn', c.peach, -0.045 * s, -0.37, 0.19, 0.18, 1.14, 0.19, 0, Math.PI - 0.13)
    b.put('stone', c.ochre, 0.06 * s, 0, 0, 0.3, 0.27, 0.32)
    b.pop()
    if (skate) b.put('gem', c.vermilion, 0.29 * s, 0.06, -0.9, 0.115, 0.12, 2.1, 0, 0, 0, 'ghost')
  }
  b.put('stone', c.black, 0, 0.055, 0, 0.99, 0.59, 0.97)
  b.put('skirt', armor, 0, 0.23, -0.065, 1, 0.22, 0.88)
  b.put('drum', c.black, 0, 0.35, -0.06, 0.43, 0.08, 0.4)
  b.put('drum', wind || skate ? c.white : c.vermilion, 0, 0.41, -0.06, 0.25, 0.08, 0.24, 0, 0, 0, 'solid')
  b.put('box', c.vermilion, 0, 0.12, 0.4, 0.53, 0.105, 0.11, 0, 0, 0, 'solid')
  b.put('thorn', c.black, 0, 0.06, 0.67, 0.28, 0.92, 0.23, 0, Math.PI / 2)
  b.pop()
}

function reel(b: Blocks, a: Actor, age: number, yaw: number, wind: number, armor: string, spin: number) {
  const recoil = a.pose === 'fire' ? 0.35 : a.pose === 'recover' ? 0.35 * (1 - ease(age / 0.17)) : 0
  // Counter-turn the axle like a caster so the three spokes stay legible.
  b.push(0, 1, 0, -yaw + 0.42 * Math.sin(yaw), -0.57 + recoil, -spin)
  b.put('hoop', c.black, 0, 0, 0, 1.79, 1.79, 3.2)
  b.put('hoop', armor, 0, 0, 0.135, 1.73, 1.73, 1.47)
  b.put('hoop', c.peach, 0, 0, 0.21, 1.59, 1.59, 0.53)
  for (let i = 0; i < 3; i++) {
    const on = wind >= (i + 1) / 3 - 0.038 || a.pose === 'fire'
    b.push(0, 0, 0, 0, 0, (-tau * i) / 3)
    b.put('box', c.black, 0, 0.43, 0, 0.22, 0.82, 0.23)
    b.put('box', on ? c.vermilion : c.blue, 0, 0.45, 0.13, 0.116, 0.57, 0.08, 0, 0, 0, 'solid')
    b.put('stone', on ? c.white : c.rust, 0, 0.72, 0.23, 0.29, 0.26, 0.22, 0, 0, 0, 'solid')
    b.pop()
  }
  b.put('drum', c.black, 0, 0, 0.14, 0.64, 0.49, 0.64, 0, Math.PI / 2)
  b.put('drum', c.vermilion, 0, 0, 0.41, 0.37, 0.1, 0.37, 0, Math.PI / 2, 0, 'solid')
  b.put('drum', c.black, 0, 0, 0.47, 0.16, 0.08, 0.16, 0, Math.PI / 2)
  b.pop()
}

function iron(b: Blocks, a: Actor, age: number, wind: number, armor: string) {
  const open = ease(a.guardBreak / 0.19)
  const walk = a.pose === 'move' ? Math.sin(age * 10) : 0
  const lift = ease(wind * 1.28)
  const stomp = a.pose === 'stamp' ? 1 : a.pose === 'recover' && !open ? 1 - ease(age / 0.25) : 0
  const heat = open ? c.paleGold : c.vermilion
  for (const s of [-1, 1]) {
    const foot = s === 1 ? lift : 0
    b.push(s * 0.52, 0.22 + foot * 0.91 + 0.3 * Math.max(0, s * walk), s * walk * 0.29 + foot * 0.68, 0, -0.48 * foot)
    b.put('box', c.black, 0, 0, 0.08, 0.82, 0.44, 1.14)
    b.put('box', armor, 0, 0.24, 0.08, 0.72, 0.28, 1.04)
    b.put('box', heat, 0, 0.02, 0.66, 0.7, 0.1, 0.05, 0, 0, 0, 'solid')
    b.pop()
  }
  b.push(
    0,
    1.05 + lift * 0.48 - 0.29 * stomp + 0.11 * Math.abs(walk),
    0,
    0,
    -0.26 * lift + 0.18 * stomp,
    0.24 * lift + walk * 0.08,
  )
  b.put('box', c.black, 0, 0, 0, 1.72, 1, 1.36)
  b.put('box', armor, 0, 0.39, 0, 1.83, 0.42, 1.48)
  b.put('box', c.ochre, 0, 0.26, 0, 1.89, 0.08, 1.52)
  b.put('box', heat, 0, 0.03, 0.69, 1.28, 0.21, 0.05, 0, 0, 0, 'solid')
  for (const s of [-1, 1]) {
    b.push(s * (0.44 + open * 0.65), -0.03, 0.76 - open * 0.45, s * open * 1.18, 0, -0.37 * s * open)
    b.put('box', c.black, 0, 0, 0, 0.81, 1.14, 0.32)
    b.put('box', armor, 0, 0, 0.16, 0.69, 0.99, 0.17)
    for (const i of [-1, 1]) b.put('box', c.peach, i * 0.15, 0, 0.25, 0.07, 0.78, 0.04)
    b.pop()
    b.put('box', c.black, s * 0.55, 0.77, -0.13, 0.21, 0.52, 0.28)
  }
  b.put('box', c.black, 0, 0.99, -0.13, 1.24, 0.23, 0.32)
  b.put('box', c.rust, 0, 1.06, -0.13, 0.76, 0.22, 0.34)
  b.put('box', c.black, 0, 0.61, 0.36, 1.25, 0.12, 0.45)
  b.put('box', heat, 0, 0.69, 0.36, 0.97, 0.06, 0.22, 0, 0, 0, 'solid')
  if (open) {
    const glow = open * (1.5 + 0.21 * Math.sin(age * 21))
    b.put('gem', c.white, 0, 0.45, 0.93, 0.71 * open, 1.04, 0.57, 0, 0, 0, 'solid')
    b.put('stone', c.paleGold, 0, 0.45, 0.94, glow, glow, glow, 0, 0, 0, 'aura')
    b.put('gem', c.paleGold, 0, 0.6, 0.93, 2.18 * open, 0.12, 0.22, 0, 0, 0, 'solid')
  }
  b.pop()
}

export function machine(b: Blocks, a: Actor, yaw: number, age: number, hit: number, spin: number) {
  const wind = a.tell ? clamp(1 - a.tell.remaining / a.tell.duration) : 0
  const armor = hit ? c.white : c.slate
  b.push(0, hit * 0.14, 0, yaw, -0.34 * hit, a.stun ? 0.23 * Math.cos(age * 22) : 0)
  if (a.kind === 'tack') tack(b, a, age, wind, armor)
  if (a.kind === 'reel') reel(b, a, age, yaw, wind, armor, spin)
  if (a.kind === 'press') iron(b, a, age, wind, armor)
  b.pop()
}
