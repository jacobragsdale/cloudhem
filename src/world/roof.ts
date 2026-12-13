import { BufferGeometry, ExtrudeGeometry, Float32BufferAttribute, Shape } from 'three'
import type { V } from '../shared'
import { fern, moss, noise, type Builder } from './builder'
import { edges, entrances, halfDepth, halfWidth, outline } from './layout'

// Cut the last course of pavers to the same mitres as the slab.
function trim(vertices: V[]) {
  for (const { distance } of edges) {
    const clipped: V[] = []
    vertices.forEach((a, i) => {
      const b = vertices[(i + 1) % vertices.length]!
      const da = distance(a), db = distance(b)
      if (da >= 0) clipped.push(a)
      if ((da < 0) !== (db < 0)) {
        const t = da / (da - db)
        clipped.push({ x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t })
      }
    })
    vertices = clipped
  }
  return vertices
}

function deck(builder: Builder) {
  const { mesh, box } = builder
  const shape = new Shape()
  outline.forEach(({ x, z }, i) => i ? shape.lineTo(x, -z) : shape.moveTo(x, -z))
  shape.closePath()
  mesh(new ExtrudeGeometry(shape, { depth: 0.76, bevelEnabled: false })
    .rotateX(-Math.PI / 2).translate(0, -0.8, 0), 'grout')

  const cuts: number[] = []
  // Long slabs alternate with cut stones. Only the boundary needs unique meshes.
  const courses = 12
  const pitch = halfDepth * 2 / courses
  for (let row = 0; row < courses; row++) {
    const z = (row + 0.5) * pitch - halfDepth
    let left = -halfWidth
    for (let col = 0; left < halfWidth; col++) {
      const seed = 31 * row + col
      const width = col === 0 && row % 2 ? 1.25 : noise(seed) < 0.32 ? 1.75 : 2.75
      const right = left + width > halfWidth - 0.8 ? halfWidth : left + width
      const x = (left + right) / 2
      const w = (right - left) / 2 - 0.019, h = pitch / 2 - 0.019
      left = right
      const tile = trim([{ x: x - w, z: z - h }, { x: x - w, z: z + h },
        { x: x + w, z: z + h }, { x: x + w, z: z - h }])
      if (tile.length === 4 && tile[0]!.x === x - w && tile[2]!.x === x + w &&
          tile[0]!.z === z - h && tile[2]!.z === z + h) {
        const tone = 0.76 + 0.31 * noise(seed * 7)
        box('tile', x, -0.026, z, 2 * w, 0.052, 2 * h, 0, tone)
        if (noise(seed + 460) < (Math.abs(x) > 7 || Math.abs(z) > 5 ? 0.54 : 0.14)) {
          const sign = noise(seed + 59) < 0.5 ? -1 : 1
          const joint = z + h * sign
          const start = x + w * (noise(seed + 91) - 0.5)
          let px = start, pz = joint
          for (let i = 0; i < 4; i++) {
            const dx = (noise(seed * 6 + i) - 0.48) * 0.53
            const dz = -sign * (0.08 + noise(seed - i) * 0.18)
            box('grout', px + dx / 2, 0.002, pz + dz / 2, 0.042 - 0.009 * i,
              0.003, Math.hypot(dx, dz) + 0.015, Math.atan2(dx, dz))
            px += dx
            pz += dz
          }
          if ((Math.abs(x) > 8 && Math.abs(joint) > 1.5) || (Math.abs(z) > 5 && Math.abs(start) > 1.65)) {
            moss(builder, start, 0, joint, 0.19, seed)
            fern(builder, start, 0, joint, 0.16, seed)
          }
        }
      } else {
        for (let i = 2; i < tile.length; i++) {
          for (const p of [tile[0]!, tile[i - 1]!, tile[i]!]) cuts.push(p.x, 0, p.z)
        }
      }
    }
  }
  const corners = new BufferGeometry()
  corners.setAttribute('position', new Float32BufferAttribute(cuts, 3))
  corners.computeVertexNormals()
  mesh(corners, 'tile')
}

function parapet(builder: Builder) {
  const { box } = builder
  for (const { a, b, length, nx, nz } of edges) {
    const angle = Math.atan2(nx, nz)
    const front = nz < -0.8
    const gate = nz === 1 || Math.abs(nx) === 1
    const height = front ? 0.15 : 0.38
    function course(ink: Parameters<Builder['box']>[0], t: number, y: number, offset: number,
      width: number, h: number, d: number, tone = 1) {
      box(ink, (a.x + b.x) / 2 + t * nz - offset * nx, y,
        (a.z + b.z) / 2 - t * nx - offset * nz, width, h, d, angle, tone)
    }
    course('ink', 0, -0.83, 0.08, length + 0.19, 0.32, 0.37)
    course('wood', 0, -0.48, 0.12, length + 0.18, 0.45, 0.35, 0.6)
    course('iron', 0, -0.26, 0.17, length + 0.26, 0.08, 0.36, 0.62)
    course('grout', 0, -0.14, 0.12, length + 0.21, 0.24, 0.32)
    // Split the south coping around the spillway just as the other sides
    // step back from their shutters. The solid slab below remains continuous.
    const gap = gate ? 1.45 : front ? 0.46 : 0
    const span = gap ? length / 2 - gap : length
    const count = Math.round(span / 1.15)
    const step = span / count
    for (const side of gap ? [-1, 1] : [1]) {
      for (let i = 0; i < count; i++) {
        const t = side * ((i + 0.5) * step + (gap || -length / 2))
        const seed = t * 12 + nx * 34 + nz * 73
        const wear = noise(seed)
        const top = height - (wear < 0.16 ? 0.09 : 0)
        course('clay', t, top / 2 - 0.08, 0.18, step - 0.032, top + 0.16, 0.36)
        course('rim', t, top, 0.2, step - 0.046, 0.085, 0.42, 0.44 + wear * 0.42)
        if (wear < 0.44) {
          const x = (a.x + b.x) / 2 + t * nz - 0.28 * nx
          const z = (a.z + b.z) / 2 - t * nx - 0.28 * nz
          moss(builder, x, top + 0.03, z, 0.37, seed)
          if (wear < 0.19) fern(builder, x, top, z, 0.52, seed)
        }
        if (i % 2 === 0) {
          course('iron', t, -0.55, 0.24, 0.25, 1.18, 0.27)
          course('brass', t, -0.46, 0.38, 0.1, 0.1, 0.03)
        }
      }
    }
  }
}

function gates({ box }: Builder) {
  for (const { at, side } of entrances) {
    const angle = side === 'north' ? 0 : side === 'west' ? Math.PI / 2 : -Math.PI / 2
    function slat(ink: Parameters<Builder['box']>[0], t: number, y: number, offset: number,
      w: number, h: number, d: number, tone = 1) {
      box(ink, at.x + t * Math.cos(angle) + offset * Math.sin(angle), y,
        at.z - t * Math.sin(angle) + offset * Math.cos(angle), w, h, d, angle, tone)
    }
    slat('ink', 0, 0.39, -1.28, 2.96, 1.28, 0.46)
    for (let i = -3; i <= 3; i++) {
      slat('wood', i * 0.36, 0.47, -1.09, 0.327, 0.99, 0.17)
      slat('brass', i * 0.36, 0.47, -0.997, 0.056, 0.89, 0.024, 0.77)
      slat('brass', i * 0.36, 0.92, -1, 0.09, 0.09, 0.075)
    }
    for (const t of [-1.38, 1.38]) {
      slat('wood', t, 0.53, -1.36, 0.42, 1.66, 0.68)
      slat('iron', t, 1.37, -1.36, 0.45, 0.16, 0.77)
      slat('brass', t, 1.2, -1.36, 0.46, 0.09, 0.73)
      slat('ink', t, 1.46, -1.36, 0.24, 0.03, 0.55)
      slat('porcelain', t, 1.48, -1.36, 0.067, 0.02, 0.32, 0.7)
    }
    slat('wood', 0, 1.065, -1.29, 2.56, 0.16, 0.51)
    slat('brass', 0, 1.15, -1.13, 2.42, 0.025, 0.06)
    for (let j = -2; j <= 2; j++) slat('brass', j * 0.45, 1.16, -1.34, 0.12, 0.035, 0.36)
    slat('iron', 0, 0.006, -0.68, 2.63, 0.012, 0.64)
    for (let i = -3; i <= 3; i++) slat('copper', i * 0.365, 0.016, -0.68, 0.31, 0.01, 0.52, 0.37)
    for (const t of [-1, -0.5, 0, 0.5, 1]) slat('brass', t, 0.027, -0.47, 0.27, 0.008, 0.065)
  }
}

export function roof(builder: Builder) {
  deck(builder)
  parapet(builder)
  gates(builder)
}
