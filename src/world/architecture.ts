import { LOOM } from '../shared'
import type { Builder } from './builder'
import { halfDepth, halfWidth } from './layout'

export function loom({ box, part, rod }: Builder, belly: Builder) {
  const z = -halfDepth - 0.24
  for (const side of [-1, 1]) {
    const x = side * 4.54
    box('wood', x, 0.77, z, 0.46, 3.35, 0.52, 0, 0.68)
    box('iron', x, 0.22, z, 0.7, 1.7, 0.7)
    box('brass', x, 1.12, z, 0.73, 0.13, 0.73)
    box('iron', x, 2.3, z, 0.67, 0.48, 0.62)
    part('peg', 'brass', x, 2.59, z, 0.245, 0.21, 0.245)
    rod('copper', { x, y: 1, z }, { x: x + side * 1.65, y: 0, z }, 0.14)
    for (let i = 0; i < 3; i++) {
      const px = side * (3.7 + 0.34 * i)
      rod('ink', { x: px, y: 2.18, z }, { x: px - side * 0.45, y: 1.3, z: LOOM.z }, 0.046)
    }
  }
  box('iron', 0, 2.18, z, 9.85, 0.38, 0.37)
  box('brass', 0, 2.41, z, 9.97, 0.092, 0.43)
  for (let i = -8; i <= 8; i++) box('copper', i * 0.46, 2.21, z, 0.085, 0.46, 0.49)

  // Billowed pockets gathered into a lower seam, with crossed stitches.
  for (let i = -4; i <= 4; i++) {
    const y = 1.86 + i * i * 0.019
    const x = i * 0.83
    belly.part('stone', 'storm', x, y + 0.32, LOOM.z - 1.1, 1.22, 0.78, 0.73, i * 0.3, 1.1 + i * 0.07)
    belly.part('stone', 'ink', x, y, LOOM.z - 1.01, 1.01, 0.71, 1.02)
    for (const side of [-1, 1]) {
      belly.rod('rim', { x: x - side * 0.2, y: y - 0.47, z: LOOM.z - 0.2 },
        { x: x + side * 0.21, y: y + 0.26, z: LOOM.z + 0.13 }, 0.049)
    }
  }
}

export function undercroft({ box, part, rod, disc, ring }: Builder) {
  // Broad, low banks behind the towers. Offset the crests across rows so
  // the silhouettes still read as separate layers on wide displays.
  for (let row = 0; row < 14; row++) {
    for (let i = -6; i <= 6; i++) {
      const wave = Math.sin(i * 1.9 + row * 7)
      const x = 5.3 * i + 1.9 * wave
      const z = -32 + 3.15 * row + Math.cos(i + row * 0.73)
      part('stone', 'storm', x, -16 + wave, z, 7.1, 2.9, 3.5, 0.1 * wave,
        1.4 + 0.4 * wave + 0.28 * (row % 3))
      if (wave < 0.08) {
        part('stone', 'cloud', x, -13 + wave, z, 4.7 + wave, 0.7, 0.92, 0.05 * wave,
          0.38 + 0.08 * wave)
      }
    }
  }

  // Roots follow the scuppers down. Branches break the silhouette of the
  // cutaway and frame the counterweights without crossing the playing plane.
  for (const side of [-1, 1]) {
    for (const distance of [2.2, 4.65, 8.6, 10.1]) {
      const x = side * distance
      const z = halfDepth + 0.12
      box('wood', x, -0.82, z, 0.55, 0.95, 0.63, 0, 0.63)
      for (let j = -1; j <= 1; j++) {
        let start = { x: x + j * 0.13, y: -1.12, z }
        for (let i = 0; i < 4; i++) {
          const end = { x: start.x + Math.sin(x * 8 + j + i * 1.5) * 0.27,
            y: start.y - 0.52 - 0.21 * Math.cos(j + x), z: z + i * 0.06 }
          rod('root', start, end, 0.102 - i * 0.022)
          start = end
        }
      }
    }
    for (const [x, z, drop] of [[6.55, 9.35, 2.18], [12.56, 7.6, 2.85], [13.56, -3.5, 2.54]] as const) {
      const px = x * side
      box('iron', px, -0.44, z, 0.8, 0.39, 0.85)
      for (const offset of [-0.21, 0.21]) {
        rod('ink', { x: px + offset, y: -0.49, z }, { x: px + offset, y: -drop, z }, 0.055)
      }
      part('peg', 'iron', px, -drop, z, 0.55, 1.12, 0.55)
      part('peg', 'copper', px, -drop + 0.47, z, 0.59, 0.17, 0.59)
      part('peg', 'brass', px, -drop + 0.58, z, 0.33, 0.09, 0.33)
      part('peg', 'ink', px, -drop - 0.48, z, 0.58, 0.21, 0.58)
    }

    // Outlying cistern towers, well below the playable plane.
    for (const [offset, y, z, r] of [[4.4, -6, -12, 2.72], [6.3, -8, -1, 3.77],
      [1.8, -9, 4.8, 1.87], [8.8, -11, -20, 4.1]] as const) {
      const x = side * (halfWidth + offset)
      disc('iron', x, y - 5, z, r * 0.82, 10)
      disc('ink', x, y - 0.29, z, r, 0.56)
      disc('wood', x, y, z, r, 0.3)
      ring('iron', x, y + 0.16, z, r * 0.88)
      disc('iron', x, y + 0.2, z, r * 0.48, 0.26)
      for (let j = 0; j < 12; j++) {
        const a = j * Math.PI / 6
        box('copper', x + r * Math.sin(a) * 0.88, y + 0.26, z + r * Math.cos(a) * 0.88,
          0.32 * r, 0.27, 0.22, a, 0.7)
      }
    }
  }
}
