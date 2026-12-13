import { BED, LOOM, PRACTICE_KNOT, WHEEL } from '../shared'
import type { Builder, Point } from './builder'
import { bed, halfDepth, halfWidth, wetCup, wetRadius } from './layout'

export function nursery({ box, disc, ring, part }: Builder) {
  const cups: Point[] = []
  function cup(x: number, y: number, z: number, r: number) {
    const height = 1.18 * r
    part('patch', 'shadow', x + r * 0.1, y + 0.003, z + r * 0.19, r, 0.006, r * 0.96)
    part('bowl', 'clay', x, y, z, r, height, r, 0, 1.18)
    part('patch', 'soil', x, y + 0.83 * height, z, r * 0.78, 0.01, r * 0.78)
    part('lip', 'rim', x, y + height + 0.001, z, r, 1, r, 0, 0.81)
    cups.push({ x, y: y + height, z })
  }

  // Seed trays: copper straps across the sleepers, with alternating
  // nursery rows left open for young plants.
  const { x, z } = BED.at
  box('wood', x, 0.39, z, BED.width, 0.78, BED.depth, 0, 0.67)
  box('soil', x, 0.8, z, BED.width - 0.23, 0.06, BED.depth - 0.23)
  for (const side of [-1, 1]) {
    box('clay', x + side * (BED.width / 2 - 0.1), 0.83, z, 0.2, 0.23, BED.depth, 0, 1.48)
    box('clay', x, 0.83, z + side * (BED.depth / 2 - 0.1), BED.width - 0.4, 0.23, 0.2, 0, 1.48)
    for (let i = -2; i <= 2; i++) {
      box('iron', x + side * 1.38, 0.5, i * 1.32, 0.24, 0.94, 0.12)
      box('brass', x + side * 1.38, 0.995, i * 1.32, 0.09, 0.04, 0.09)
    }
  }
  for (let row = 0; row < 11; row++) {
    const pz = bed.top + 0.55 + row * 0.49
    for (let col = -2; col <= 2; col++) {
      const px = x + col * 0.49
      if (row % 4 !== 1) cup(px, 0.83, pz, 0.198)
      else {
        for (const side of [-1, 1]) {
          part('stone', 'leaf', px + side * 0.09, 0.94, pz + side * 0.034,
            0.107, 0.13 + Math.cos(px * 5) * 0.035, 0.17, side * 0.74, 0.6)
        }
      }
    }
  }

  // Mirror banks of nesting pots, stepping back from each threshold.
  for (const side of [-1, 1]) {
    for (const end of [-1, 1]) {
      for (let i = 0; i < 15; i++) {
        cup(side * (3.35 + 0.475 * i), 0, end * (halfDepth - 0.33), 0.19)
        if (i > 5 && i < 14) cup(side * (3.59 + 0.475 * i), 0, end * (halfDepth - 0.76), 0.18)
      }
      for (let i = 0; i < 10; i++) {
        cup(side * (halfWidth - 0.33), 0, end * (2.1 + 0.47 * i), 0.19)
        if (i >= 5) cup(side * (halfWidth - 0.76), 0, end * (2.32 + 0.47 * i), 0.18)
      }
      for (let i = 0; i < 7; i++) {
        cup(side * (halfWidth - 0.665 - 0.307 * i), 0, end * (6.64 + 0.307 * i), 0.19)
      }
    }
  }

  disc('iron', wetCup.x, 0.016, wetCup.z, 0.53, 0.032)
  ring('rim', wetCup.x, 0.034, wetCup.z, 0.485)
  cup(wetCup.x, 0.035, wetCup.z, wetRadius)
  return cups
}

export function channels({ box, disc }: Builder) {
  const { at, radius } = WHEEL
  const { x, z } = PRACTICE_KNOT
  const paths: [number, number][][] = [
    [[LOOM.x, LOOM.z], [-3.4, -6.2], [BED.at.x, -6.2], [BED.at.x, bed.top]],
    [[LOOM.x, LOOM.z], [3.4, -6.2], [at.x, -6.2], [at.x, at.z - radius]],
    [[BED.at.x, bed.bottom], [BED.at.x, z], [-2, z], [x, z]],
    [[at.x, at.z + radius], [at.x, z], [2, z], [x, z]],
    [[x, z], [x, halfDepth]],
  ]
  return paths.map(path => {
    const points = path.map(([px, pz]) => ({ x: px, z: pz, y: 0.018 }))
    points.forEach((a, i) => {
      if (!i) return
      const b = points[i - 1]!
      const dx = a.x - b.x, dz = a.z - b.z
      const length = Math.hypot(dx, dz)
      const angle = Math.atan2(dx, dz)
      const mx = (a.x + b.x) / 2, mz = (a.z + b.z) / 2
      box('gutter', mx, 0.004, mz, 0.17, 0.008, length + 0.012, angle)
      for (const sign of [-1, 1]) {
        box('copper', mx + sign * dz * 0.108 / length, 0.006, mz - sign * dx * 0.108 / length,
          0.044, 0.012, length, angle, 1.44)
      }
      if (i < points.length - 1) disc('gutter', a.x, 0.006, a.z, 0.13, 0.012)
    })
    return points
  })
}

export function spool(base: Builder, wheel: Builder) {
  const { x, z } = WHEEL.at
  const r = WHEEL.radius
  base.disc('gutter', x, 0.012, z, r + 0.52, 0.024)
  base.ring('copper', x, 0.026, z, r + 0.49)
  base.disc('shadow', x, 0.04, z, r + 0.17, 0.04)
  wheel.disc('iron', 0, 0.15, 0, r, 0.24)
  wheel.disc('wood', 0, 0.51, 0, r * 0.78, 0.51)
  for (let i = 0; i < 4; i++) wheel.disc('rim', 0, 0.33 + i * 0.11, 0, r * 0.8, 0.052)
  wheel.disc('iron', 0, 0.83, 0, r, 0.19)
  wheel.disc('ink', 0, 0.93, 0, r * 0.88, 0.028)
  wheel.ring('copper', 0, 0.953, 0, r * 0.99)
  wheel.ring('brass', 0, 0.954, 0, r * 0.76)
  for (let i = 0; i < 12; i++) {
    const a = i * Math.PI / 6
    const sin = Math.sin(a), cos = Math.cos(a)
    wheel.box('wood', 0.95 * sin, 0.98, 0.95 * cos, 0.18, 0.105, 1.25, a + 0.18)
    wheel.part('peg', 'brass', 1.56 * sin, 1.047, 1.56 * cos, 0.068, 0.04, 0.068)
  }
  wheel.disc('copper', 0, 1.054, 0, 0.59, 0.17)
  wheel.ring('rim', 0, 1.144, 0, 0.5)
  wheel.part('peg', 'iron', 0, 1.18, 0, 0.36, 0.18, 0.36)
  wheel.part('peg', 'brass', 0, 1.29, 0, 0.21, 0.06, 0.21)
}
