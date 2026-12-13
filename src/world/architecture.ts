import { CAMERA_PITCH, LOOM } from '../shared'
import { fern, moss, noise, type Builder } from './builder'
import { halfDepth, halfWidth } from './layout'

export function loom(base: Builder, canopy: Builder, clasp: Builder) {
  const { box, part, rod } = base
  const z = -halfDepth - 0.32
  for (const side of [-1, 1]) {
    // Split pylons taper up in offset courses, with a deep cut down each face.
    const x = side * 4.31
    box('ink', x, 0.41, z, 1.68, 1.74, 1.12)
    box('iron', x, 1.26, z, 1.53, 0.28, 1.05)
    box('brass', x, 1.45, z, 1.41, 0.105, 1)
    for (const half of [-1, 1]) {
      const px = x + side * half * 0.36
      const top = half === -1 ? 3.61 : 3.24 + side * 0.18
      box('wood', px, (top + 1.5) / 2, z, 0.59, top - 1.5, 0.87)
      box('clay', px, top, z, 0.61, 0.16, 0.9, 0, 0.98)
      box('iron', px, top - 0.48, z + 0.46, 0.43, 0.89, 0.13, 0, 0.72)
      box('ink', px, top - 0.39, z + 0.535, 0.26, 0.72, 0.048)
      part('gem', 'brass', px, top - 0.4, z + 0.58, 0.17, 0.39, 0.09)
      part('gem', 'porcelain', px, top - 0.33, z + 0.66, 0.085, 0.27, 0.06)
      if (half === 1) {
        moss(base, px, top + 0.08, z, 0.41, px)
        fern(base, px, top + 0.05, z, 0.46, px)
      }
    }
    box('porcelain', x, 2.3, z + 0.3, 0.049, 1.46, 0.055)
    for (let j = 0; j < 3; j++) {
      const px = x + side * (0.97 + 0.52 * j)
      const h = 2.32 - j * 0.67
      box('wood', px, h / 2, z, 0.48, h, 0.76)
      box('iron', px, h, z, 0.48, 0.13, 0.85)
      moss(base, px, h + 0.05, z, 0.34, px)
      rod('brass', { x: side * 3.94, y: 3.6 - j * 0.34, z: z + 0.44 },
        { x: side * 1.15, y: 3.05 - j * 0.63, z: LOOM.z - 0.4 }, 0.043, 0.86)
    }
  }

  // Dark overlapping folds sag towards the fastening. The stitches sit on
  // the near face so their crossings survive the steep orthographic view.
  for (let i = -4; i <= 4; i++) {
    const x = i * 0.78
    const y = 1.92 + i * i * 0.041
    canopy.part('stone', 'storm', x, y + 0.54, z + 0.18, 1.02, 0.81, 0.66, x, 1.15 + noise(i))
    canopy.part('stone', 'ink', x, y, z + 0.61, 0.99, 0.78, 0.94, i * 0.31)
    if (i === 0) continue
    for (const side of [-1, 1]) {
      canopy.rod('porcelain', { x: x - side * 0.235, y: y - 0.49, z: LOOM.z + 0.21 },
        { x: x + side * 0.23, y: y + 0.32, z: LOOM.z + 0.24 }, 0.044, 1.52)
    }
  }

  // Align the relic with the image plane. Its lower point meets Art's knot.
  const pitch = -CAMERA_PITCH * Math.PI / 180
  for (const roll of [0, Math.PI]) {
    part('arc', 'wood', 0, 2.84, -8.13, 1.69, 1.69, 1, 0, 1, pitch, roll)
    part('arc', 'brass', 0, 2.88, -8.08, 1.62, 1.62, 1, 0, 1.66, pitch, roll)
    part('arc', 'rim', 0, 2.91, -8.04, 1.34, 1.34, 1, 0, 0.88, pitch, roll)
  }
  clasp.part('gem', 'brass', 0, 3, -7.93, 0.49, 1.19, 0.2, 0, 1.18, pitch)
  clasp.part('gem', 'water', 0, 3.13, -7.76, 0.32, 1.03, 0.22, 0, 0.97, pitch)
  clasp.part('peg', 'brass', LOOM.x, 1.72, LOOM.z + 0.13, 0.19, 0.28, 0.19)
}

function roots(base: Builder, x: number, y: number, z: number, seed: number) {
  for (let j = -1; j <= 1; j++) {
    let a = { x: x + j * 0.16, y, z }
    const length = 0.34 + noise(seed + j) * 0.52
    for (let i = 0; i < 5; i++) {
      const b = { x: a.x + Math.sin(seed + j + i * 1.3) * 0.29 + j * 0.08,
        y: a.y - length, z: a.z + 0.075 }
      base.rod(j === 0 ? 'ink' : 'root', a, b, 0.115 - i * 0.023)
      if (i < 3 && noise(seed - i + j) < 0.59) {
        base.part('gem', 'leaf', a.x + 0.1, a.y - 0.12, a.z + 0.04, 0.135, 0.28, 0.11, 0, 1.6, 0, 0.72)
      }
      a = b
    }
  }
}

function aqueduct({ box, part }: Builder, x: number, y: number, z: number, broken: boolean) {
  for (const side of [-1, 1]) {
    box('wood', x + side * 2.04, y - 3.8, z, 0.79, 7.6, 1.12)
    box('clay', x + side * 2.04, y, z, 0.97, 0.36, 1.26, 0, 0.55)
    if (!broken || side < 0) box('wood', x + side * 1.02, y + 2.39, z, 2.03, 0.4, 1.02)
  }
  for (let i = -6; i <= 6; i++) {
    if (broken && i >= 0 && i < 4) continue
    const a = i * Math.PI / 13
    part('box', 'wood', x + 2.04 * Math.sin(a), y + 2.04 * Math.cos(a), z,
      0.51, 0.62, 0.96, 0, 1.35 + noise(i), 0, -a)
  }
}

export function undercroft(base: Builder) {
  const { box, part, rod } = base
  // Staggered, broad facets of violet cloud behind the old waterworks.
  for (let row = 0; row < 12; row++) {
    for (let i = -6; i <= 6; i++) {
      const wave = Math.sin(i * 1.9 + row * 7)
      const x = 5.3 * i + 1.9 * wave
      const z = -29 + 3.25 * row + Math.cos(i + row * 0.73)
      part('stone', 'storm', x, -12.4 + wave, z, 7.8, 3.4, 3.6, 0.12 * wave,
        1.3 + 0.5 * wave + 0.27 * (row % 3))
      if (wave < 0.06) {
        part('stone', 'cloud', x, -10 + wave, z, 5.3 + wave, 1.1, 1.35, 0.07 * wave, 0.5 + 0.23 * wave)
      }
    }
  }
  for (const side of [-1, 1]) {
    for (const [index, distance] of [1.26, 3.87, 6.43, 8.91, 10.14, 11.76, 12.8].entries()) {
      const x = side * distance, z = halfDepth - Math.max(0, distance - 10.5)
      const height = 1.36 + noise(x) * 2.4
      box('wood', x, -height / 2 - 0.27, z, 0.77, height, 0.88)
      box('clay', x, -0.54, z, 0.95, 0.34, 1, 0, 0.75)
      box('brass', x, -0.74, z, 0.81, 0.08, 0.94, 0, 0.7)
      part('stone', 'wood', x, -height - 0.23, z, 0.54, 0.85, 0.56, x)
      moss(base, x, -0.36, z + 0.43, 0.54, x)
      roots(base, x, -0.41, z + 0.49, x * 4)
      if (index < 4) {
        let a = { x, y: -0.7, z: z + 0.47 }
        for (let i = 1; i <= 6; i++) {
          const b = { x: x + side * i * 0.43, y: -0.7 - 0.96 * Math.sin(i * Math.PI / 6), z: a.z }
          rod('ink', a, b, 0.049)
          a = b
        }
      }
    }
    for (const z of [-6.1, -4.2, 2.2, 5.7]) {
      const x = side * (halfWidth + 0.22)
      box('wood', x, -2.24, z, 0.84, 4.23, 0.88)
      moss(base, x, -0.1, z, 0.46, z)
      roots(base, x + side * 0.4, -0.16, z, z)
    }

    for (let i = 0; i < 4; i++) {
      aqueduct(base, side * (10.8 + i * 4.08), -6.7, -15.71 + side * 0.46, i === 1 || i === 3)
      aqueduct(base, side * (14.4 + i * 4.08), -7.2, 2.6 + side, i === 0 || i === 2)
    }
    for (const [offset, top, z, width] of [[2.5, -3.4, -7, 1.52], [4.8, -5.7, -1, 1.83],
      [1.7, -6.1, 5, 1.08], [8.3, -4.1, -14, 2.41], [-4.3, -4.4, -15.6, 1.38],
      [0.35, -4.9, -16, 1.72], [9.2, -4.4, 2, 1.45]] as const) {
      const x = side * (halfWidth + offset), y = top + noise(x) * 1.3
      box('wood', x, y - 6, z, width, 12, width, 0.24, 1.34)
      box('iron', x, y - 0.48, z, width * 1.1, 0.23, width * 1.1, 0.24, 0.48)
      for (let j = -1; j <= 1; j++) {
        const h = 0.42 + noise(x + j) * 2.65
        const px = x + j * width * 0.32
        box('wood', px, y + h / 2, z, width * 0.27, h, width * 0.8, 0.24, 1.33)
        if (!j) box('porcelain', px, y + h / 2, z + width * 0.45, 0.054, h * 0.65, 0.09, 0, 0.52)
      }
    }
  }
}
