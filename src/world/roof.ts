import { BufferGeometry, ExtrudeGeometry, Float32BufferAttribute, Shape } from 'three'
import type { V } from '../shared'
import type { Builder } from './builder'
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

function deck({ mesh, box }: Builder) {
  const shape = new Shape()
  outline.forEach(({ x, z }, i) => i ? shape.lineTo(x, -z) : shape.moveTo(x, -z))
  shape.closePath()
  mesh(new ExtrudeGeometry(shape, { depth: 0.76, bevelEnabled: false })
    .rotateX(-Math.PI / 2).translate(0, -0.8, 0), 'grout')

  const cuts: number[] = []
  const pitch = 1.625
  for (let row = 0; row < 2 * halfDepth; row++) {
    const z = row - halfDepth + 0.5
    for (let col = 0; col <= 2 * halfWidth / pitch; col++) {
      const x = (col + (row % 2 ? 0 : 0.5)) * pitch - halfWidth
      const w = pitch / 2 - 0.01, h = 0.484
      const tile = trim([{ x: x - w, z: z - h }, { x: x - w, z: z + h },
        { x: x + w, z: z + h }, { x: x + w, z: z - h }])
      if (tile.length === 4 && tile[0]!.x === x - w && tile[2]!.x === x + w &&
          tile[0]!.z === z - h && tile[2]!.z === z + h) {
        const tone = 0.94 + 0.02 * ((row * 17 + col * 31 + col * row) % 7)
        box('tile', x, -0.003, z, 2 * w, 0.006, 2 * h, 0, tone)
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

function parapet({ box }: Builder) {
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
    course('copper', 0, -0.26, 0.17, length + 0.26, 0.08, 0.36)
    course('grout', 0, -0.14, 0.12, length + 0.21, 0.24, 0.32)
    const span = gate ? length / 2 - 1.45 : length
    const count = Math.round(span / 1.15)
    const step = span / count
    for (const side of gate ? [-1, 1] : [1]) {
      for (let i = 0; i < count; i++) {
        const t = side * ((i + 0.5) * step + (gate ? 1.45 : -length / 2))
        course('clay', t, height / 2 - 0.08, 0.18, step - 0.025, height + 0.16, 0.36)
        course('rim', t, height, 0.2, step - 0.023, 0.055, 0.4, 0.82)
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
      slat('copper', i * 0.36, 0.47, -1.09, 0.327, 0.99, 0.17, i % 2 ? 1.05 : 0.78)
      slat('brass', i * 0.36, 0.92, -1, 0.09, 0.09, 0.075)
    }
    for (const t of [-1.38, 1.38]) {
      slat('iron', t, 0.53, -1.2, 0.26, 1.36, 0.54)
      slat('brass', t, 1.23, -1.2, 0.29, 0.08, 0.56)
    }
    slat('copper', 0, 1.065, -1.22, 2.56, 0.085, 0.51)
    slat('iron', 0, 0.006, -0.68, 2.63, 0.012, 0.64)
    for (let i = -3; i <= 3; i++) slat('copper', i * 0.365, 0.016, -0.68, 0.31, 0.01, 0.52, 1.38)
    for (const t of [-1, -0.5, 0, 0.5, 1]) slat('brass', t, 0.027, -0.47, 0.27, 0.008, 0.065)
  }
}

export function roof(builder: Builder) {
  deck(builder)
  parapet(builder)
  gates(builder)
}
