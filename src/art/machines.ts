import type { Actor } from '../shared'
import { Blocks, clamp, ease, pitch, tau } from './blocks'
import { ink as c } from './print'

// Split lozenge suspended between pieces of stone. In its own plane so
// the same glyph can face up on an altar and out from a rolling axle.
function rune(b: Blocks, light: string, scale: number, split: number) {
  if (scale <= 0) return
  b.push(0, 0, 0, 0, 0, 0, scale)
  for (const s of [-1, 1]) {
    b.push(s * (0.166 + 0.38 * split), -0.15 * split, 0, 0, 0, s * split)
    for (const v of [-1, 1]) {
      b.put('box', light, 0, 0.134 * v, 0, 0.078, 0.35, 0.069, 0, 0, s * v * 0.64, 'solid')
    }
    b.pop()
  }
  b.put('gem', c.chalk, 0, 0, 0.033, 0.179 * (1 - split), 0.29, 0.13, 0, 0, 0, 'solid')
  b.pop()
}

function tack(b: Blocks, a: Actor, age: number, wind: number, stone: string, light: string, split: number) {
  const skate = a.pose === 'charge'
  const jam = a.pose === 'recover' ? 1 - ease((age - 0.42) / 0.18) : 0
  const step = a.pose === 'move' ? Math.sin(age * 22) : 0
  const fold = skate ? 1 : ease(wind)
  const h = 0.71 - 0.29 * fold - 0.12 * jam + 0.071 * Math.abs(step)
  b.push(0, h, -0.18 * fold, 0, 0.09 + jam * 0.76, jam * 0.1 * Math.sin(age * 48))
  for (const s of [-1, 1]) {
    // Each pointed skid extends forward from its own hinge. Aim along
    // the full hip-to-toe vector to avoid folding one leg under the eye.
    const dx = s * (0.54 - 0.26 * fold)
    const dz = 0.62 + 0.56 * fold + 0.18 * step * s
    const dy = 0.05 - h + 0.21 * Math.max(0, step * s)
    const len = Math.hypot(dx, dy, dz)
    b.push(s * (0.295 + 0.34 * split), 0.02, 0.045, Math.atan2(dx, dz), Math.atan2(Math.hypot(dx, dz), dy))
    b.put('thorn', c.black, 0, len * 0.43, 0, 0.449, len * 1.19, 0.502)
    b.put('thorn', stone, 0, len * 0.43, -0.046, 0.383, len * 1.15, 0.45)
    b.put('gem', light, s * 0.077, len * 0.43, -0.177, 0.094, len, 0.116, 0, 0, s * 0.12, 'solid')
    b.put('stone', c.black, 0, 0, 0, 0.386, 0.394, 0.38)
    b.put('gem', light, 0, 0, -0.17, 0.228, 0.32, 0.226, 0, 0, 0, 'solid')
    b.pop()
    if (skate) b.put('gem', c.magenta, 0.39 * s, 0.06, -0.9, 0.14, 0.12, 2.02, 0, 0, 0, 'ghost')
  }
  b.put('stone', c.black, 0, 0.09, 0, 1.05, 0.7, 1)
  b.put('gem', stone, 0, 0.235, -0.12, 0.968, 0.41, 1.29)
  b.put('thorn', c.black, 0, 0.039, 0.51, 0.32, 1.05, 0.27, 0, Math.PI / 2)
  b.put('gem', light, 0, 0.22, 0.48, 0.115, 0.08, 0.72, 0, 0.21, 0, 'solid')
  b.put('drum', c.black, 0, 0.413, 0, 0.664, 0.11, 0.629)
  b.push(0, 0.536, 0, 0, -Math.PI / 2, Math.PI / 2)
  rune(b, light, 1.18, split)
  b.pop()
  b.pop()
}

function reel(
  b: Blocks,
  a: Actor,
  age: number,
  yaw: number,
  wind: number,
  stone: string,
  light: string,
  spin: number,
  split: number,
) {
  const firing = a.pose === 'fire'
  const recoil = firing ? 0.36 : a.pose === 'recover' ? 0.36 * (1 - ease(age / 0.17)) : 0
  b.push(0, 1, 0, -yaw + 0.38 * Math.sin(yaw), -pitch + 0.26 + recoil, -spin)
  for (let i = 0; i < 3; i++) {
    const on = wind >= (i + 1) / 3 - 0.054 || firing
    // Three independent keystones break away from the axle when stunned.
    b.push(0, 0, 0, 0, 0, (i * tau) / 3)
    b.push(0, 0.28 * split, 0, 0, 0, 0.33 * split)
    for (let j = -2; j <= 2; j++) {
      b.push(0, 0, 0, 0, 0, j * 0.35)
      b.put('box', c.black, 0, 0.8, 0, 0.316, 0.265, 0.34)
      b.put('box', stone, 0, 0.842, 0.1, 0.28, 0.155, 0.24)
      b.put('box', j === 0 ? c.moonstone : light, 0, 0.782, 0.23, 0.261, 0.052, 0.06, 0, 0, 0, 'solid')
      b.pop()
    }
    b.put('gem', c.black, 0, 0.484, 0, 0.28, 0.84, 0.28)
    b.put('gem', on ? light : c.dusk, 0, 0.48, 0.144, 0.127, 0.692, 0.139, 0, 0, 0, 'solid')
    b.put('gem', on ? c.white : c.violet, 0, 0.876, 0.254, 0.202, 0.366, 0.161, 0, 0, 0, 'solid')
    b.pop()
    b.pop()
  }
  b.put('drum', c.black, 0, 0, 0.12, 0.695, 0.359, 0.695, 0, Math.PI / 2)
  b.push(0, 0, 0.371, 0, 0, spin)
  rune(b, light, 1.15, split)
  b.pop()
  b.pop()
}

function altar(b: Blocks, a: Actor, age: number, wind: number, stone: string, light: string, split: number) {
  const open = ease(a.guardBreak / 0.19)
  const walk = a.pose === 'move' ? Math.sin(age * 10) : 0
  const lift = ease(wind * 1.28)
  const stomp = a.pose === 'stamp' ? 1 : a.pose === 'recover' && !open ? 1 - ease(age / 0.25) : 0
  for (const s of [-1, 1]) {
    const foot = s === 1 ? lift : 0
    b.push(s * 0.52, 0.22 + foot * 0.97 + 0.27 * Math.max(0, s * walk), s * walk * 0.29 + foot * 0.76, 0, -0.5 * foot)
    b.put('box', c.black, 0, 0, 0.08, 0.84, 0.44, 1.17)
    b.put('box', stone, 0, 0.24, 0.08, 0.72, 0.28, 1.04)
    b.put('box', light, 0, 0.03, 0.678, 0.68, 0.102, 0.048, 0, 0, 0, 'solid')
    b.pop()
  }
  b.push(
    0,
    1.01 + lift * 0.45 - 0.28 * stomp + 0.11 * Math.abs(walk),
    0,
    0,
    -0.29 * lift + 0.18 * stomp,
    0.24 * lift + walk * 0.08,
  )
  b.put('box', c.black, 0, 0, 0, 1.77, 1, 1.48)
  b.put('box', light, 0, 0.091, 0, 1.81, 0.093, 1.505, 0, 0, 0, 'solid')
  b.put('box', stone, 0, 0.38, 0, 1.88, 0.39, 1.58)
  b.put('box', c.night, 0, 0.584, 0, 1.59, 0.108, 1.32)
  for (const s of [-1, 1]) {
    // Bifurcate the shield and leave the bright core fully exposed.
    b.push(s * (0.46 + 0.67 * open), -0.03, 0.8 - 0.46 * open, s * open * 1.26, 0, -0.39 * s * open)
    b.put('box', c.black, 0, 0, 0, 0.873, 1.22, 0.36)
    b.put('box', stone, 0, 0, 0.16, 0.74, 1.047, 0.19)
    b.put('box', c.moonstone, 0, 0.594, 0, 0.772, 0.113, 0.329)
    b.put('box', light, -s * 0.26, 0, 0.271, 0.075, 0.836, 0.064, 0, 0, 0, 'solid')
    b.put('gem', light, 0.073 * s, 0, 0.266, 0.208, 0.511, 0.074, 0, 0, 0, 'solid')
    b.pop()
    for (const z of [-1, 1]) {
      b.push(s * (0.698 + 0.14 * open), 0.684, z * 0.59)
      b.put('box', c.black, 0, 0, 0, 0.389, 0.374, 0.366)
      b.put('box', c.moonstone, 0, 0.162, 0, 0.288, 0.128, 0.257)
      b.put('box', light, 0, 0.25, 0, 0.16, 0.065, 0.161, 0, 0, 0, 'solid')
      b.pop()
    }
  }
  b.push(0, 0.773, 0, 0, -Math.PI / 2)
  rune(b, light, 1.73, Math.max(open, split))
  b.pop()
  if (open) {
    b.put('gem', c.paleGold, 0, 0.54, 0.64, 0.83 * open, 1.16, 0.698, 0, 0, 0, 'solid')
    b.put('gem', c.white, 0, 0.65, 0.74, 1.71 * open, 0.126, 0.29, 0, 0, 0, 'solid')
  }
  b.pop()
}

export function machine(b: Blocks, a: Actor, yaw: number, age: number, hit: number, spin: number, time = age) {
  const wind = a.tell ? clamp(1 - a.tell.remaining / a.tell.duration) : 0
  const split = ease(a.stun / 0.16)
  const launch = a.pose === 'charge' || a.pose === 'fire' || a.pose === 'stamp'
  const light = split || a.guardBreak ? c.slate : launch ? c.magenta : a.tell ? c.vermilion : c.violet
  const stone = hit ? c.chalk : c.slate
  const y = a.kind === 'press' ? 1.94 + 0.45 * wind : a.kind === 'tack' ? 1.27 - 0.3 * wind : 1.23
  const glow = launch ? 2.58 : 1.48 + wind * 0.59 + 0.17 * Math.cos(time * 5 + a.id)
  if (!split) b.halo(a.guardBreak ? c.saffron : light, 0, y, 0, glow)
  b.push(0, hit * 0.14, 0, yaw, -0.34 * hit, split * 0.27 * Math.cos(age * 22))
  if (a.kind === 'tack') tack(b, a, age, wind, stone, light, split)
  if (a.kind === 'reel') reel(b, a, age, yaw, wind, stone, light, spin, split)
  if (a.kind === 'press') altar(b, a, age, wind, stone, light, split)
  b.pop()
}
