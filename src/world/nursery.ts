import { BED, LOOM, PRACTICE_KNOT, WHEEL } from '../shared'
import { fern, moss, noise, type Builder, type Point } from './builder'
import { bed, halfDepth, halfWidth, wetCup, wetRadius } from './layout'

export function nursery(base: Builder) {
  const { box, disc, ring, part } = base
  const cups: Point[] = []
  function cup(x: number, y: number, z: number, r: number) {
    const height = 1.18 * r
    part('patch', 'shadow', x + r * 0.1, y + 0.003, z + r * 0.19, r, 0.006, r * 0.96)
    const seed = x * 15 + z
    const spin = seed * 1.72
    part('bowl', 'clay', x, y, z, r, height, r, spin, 0.74 + noise(seed) * 0.65)
    part('patch', 'ink', x, y + 0.69 * height, z, r * 0.73, 1, r * 0.73)
    part('lip', 'rim', x, y + height + 0.002, z, r, 1, r, spin + Math.PI / 2, 0.45 + 0.42 * noise(seed))
    // A single worn drop on the near facet below the lip.
    part('gem', 'brass', x, y + height * 0.76, z + r * 0.954, r * 0.12, r * 0.24, r * 0.1, 0, 0.68)
    cups.push({ x, y: y + height, z })
  }

  // The recessed earth stays at the original offering height, below the coping.
  const { x, z } = BED.at
  box('wood', x, 0.39, z, BED.width, 0.78, BED.depth)
  box('soil', x, 0.8, z, BED.width - 0.23, 0.06, BED.depth - 0.23)
  for (const side of [-1, 1]) {
    for (let i = -2; i <= 2; i++) {
      const px = x + side * (BED.width / 2 - 0.13)
      const pz = z + i * 1.2
      box('clay', px, 0.56, pz, 0.26, 1.09, 1.17, 0, 0.8)
      box('rim', px, 1.11, pz, 0.26, 0.08, 1.16, 0, 0.7)
      box('brass', px, 1.16, pz - 0.51, 0.26, 0.04, 0.061)
      moss(base, px, 1.14, pz + 0.18, 0.28, px + pz)
      if (i % 2) fern(base, px, 1.14, pz, 0.47, px + pz)
    }
    const end = z + side * (BED.depth / 2 - 0.13)
    box('clay', x, 0.55, end, BED.width - 0.54, 1.1, 0.26)
    box('rim', x, 1.1, end, BED.width - 0.54, 0.08, 0.26, 0, 0.76)
    box('wood', x, 0.68, end, 0.52, 1.26, 0.26)
    part('gem', 'brass', x, 1.32, end, 0.19, 0.07, 0.14)
    part('gem', 'porcelain', x, 1.38, end, 0.086, 0.05, 0.09)
    for (const dir of [-1, 1]) {
      box('wood', x + dir * 1.26, 0.61, end - side * 0.11, 0.48, 1.22, 0.48)
      moss(base, x + dir * 1.26, 1.22, end, 0.32, side * dir)
      fern(base, x + dir * 1.26, 1.21, end, 0.56, side * dir)
    }
  }
  for (let row = 0; row < 11; row++) {
    const pz = bed.top + 0.55 + row * 0.49
    for (let col = -2; col <= 2; col++) {
      const px = x + col * 0.49
      if (row % 4 !== 1) cup(px, 0.83, pz, 0.198)
      else {
        moss(base, px, 0.85, pz, 0.22, px + pz)
        fern(base, px, 0.88, pz, 0.33 + noise(px + pz) * 0.21, px * 7 + pz)
      }
    }
  }

  // Banks of dry offerings, stepping back from each threshold.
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
  ring('brass', wetCup.x, 0.034, wetCup.z, 0.485)
  for (const side of [-1, 1]) {
    part('arc', 'brass', wetCup.x, 0.038, wetCup.z, 0.72, 0.72, 1, side > 0 ? 0 : Math.PI, 1, -Math.PI / 2)
    fern(base, wetCup.x + side * 0.48, 0.036, wetCup.z - 0.22, 0.32, side)
  }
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
      box('ink', mx, 0.004, mz, 0.24, 0.008, length + 0.012, angle)
      box('gutter', mx, 0.009, mz, 0.135, 0.004, length, angle)
      for (const sign of [-1, 1]) {
        box('iron', mx + sign * dz * 0.131 / length, 0.006, mz - sign * dx * 0.131 / length,
          0.032, 0.012, length, angle, 0.5)
      }
      // Leave the centre clear for the rising cyan water at y = 0.026.
      for (let j = 0.46; j < length - 0.26; j += 1.18) {
        const px = b.x + dx * j / length, pz = b.z + dz * j / length
        box('porcelain', px, 0.014, pz, 0.048, 0.004, 0.35, angle, 0.46)
        box('brass', px, 0.017, pz, 0.23, 0.004, 0.046, angle, 0.56)
      }
      if (i < points.length - 1) {
        disc('gutter', a.x, 0.008, a.z, 0.23, 0.016)
        box('brass', a.x, 0.018, a.z, 0.19, 0.004, 0.19, Math.PI / 4, 0.65)
        box('porcelain', a.x, 0.021, a.z, 0.095, 0.003, 0.095, Math.PI / 4)
      }
    })
    return points
  })
}

export function astrolabe(base: Builder, wheel: Builder) {
  const { x, z } = WHEEL.at
  const r = WHEEL.radius
  base.disc('gutter', x, 0.009, z, r + 0.5, 0.018)
  base.ring('iron', x, 0.02, z, r + 0.5, 0.58)
  base.ring('wood', x, 0.021, z, r + 0.26)
  base.disc('wood', x, 0.18, z, r, 0.32)
  base.ring('brass', x, 0.35, z, r, 0.81)
  base.disc('ink', x, 0.36, z, 1.49, 0.045)
  wheel.disc('storm', 0, 0.46, 0, 0.98, 0.11, 0.48)
  wheel.ring('iron', 0, 0.53, 0, 0.98)
  wheel.ring('brass', 0, 0.76, 0, 1.25)
  wheel.ring('iron', 0, 0.77, 0, 1.48)
  for (let i = 0; i < 32; i++) {
    const a = i * Math.PI / 16
    const sin = Math.sin(a), cos = Math.cos(a)
    const major = i % 4 === 0
    wheel.box('clay', 1.49 * sin, 0.54, 1.49 * cos, 0.22, 0.43, 0.38, a, major ? 1.4 : 0.82)
    wheel.box(major ? 'brass' : 'wood', 1.35 * sin, 0.59, 1.35 * cos, 0.24, 0.28, 0.31, a)
    if (major) {
      wheel.box('brass', 1.12 * sin, 0.56, 1.12 * cos, 0.098, 0.13, 0.52, a)
      wheel.part('gem', 'porcelain', 1.49 * sin, 0.81, 1.49 * cos, 0.085, 0.072, 0.17, a)
    } else if (i % 2) {
      wheel.box('porcelain', 1.31 * sin, 0.774, 1.31 * cos, 0.042, 0.012, 0.107, a + 0.46, 0.92)
    }
  }

  // An eight-point compass seen through the hollow gear. The drop lies on its side.
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4
    wheel.part('gem', 'rim', Math.sin(a) * 0.58, 0.524, Math.cos(a) * 0.58,
      0.065, 0.024, i % 2 ? 0.19 : 0.34, a, 0.64)
    wheel.part('gem', 'porcelain', Math.sin(a + 0.34) * 0.81, 0.53, Math.cos(a + 0.34) * 0.81,
      0.037, 0.05, 0.047, a)
  }
  for (const side of [-1, 1]) {
    wheel.part('arc', 'brass', 0, 0.64, 0, 0.66, 0.66, 1, side * Math.PI / 2, 1.55, -Math.PI / 2)
  }
  wheel.part('gem', 'wood', 0, 0.59, 0, 0.55, 0.22, 0.27)
  wheel.part('gem', 'water', 0, 0.73, 0, 0.43, 0.15, 0.15, 0, 0.62)
}
