import { BufferGeometry, Color, DynamicDrawUsage, Float32BufferAttribute, InstancedMesh, Object3D } from 'three'
import type { RoomGroup, V } from '../shared'
import { Blocks, bearing, clamp, distance, ease, mix, noise, tau } from './blocks'
import { ink as c, type Press } from './print'

// A single cut-paper flower with five creased petals, a raised gold heart,
// narrow stem and two leaves. The rim of the pot is local zero.
function flower() {
  const vertices: number[] = []
  const colors: number[] = []
  type Point = [number, number, number]
  function face(color: string, ...points: Point[]) {
    const rgb = new Color(color)
    for (const v of points) {
      vertices.push(...v)
      colors.push(rgb.r, rgb.g, rgb.b)
    }
  }
  const top: Point = [0, 0.33, 0]
  for (let i = 0; i < 5; i++) {
    const a = (tau * i) / 5
    const point = (r: number, h: number, offset: number): Point => [r * Math.sin(a + offset), h, r * Math.cos(a + offset)]
    const left = point(0.18, 0.41, -0.51),
      right = point(0.18, 0.41, 0.51)
    const tip = point(0.252, 0.445, 0)
    const crease = point(0.164, 0.364, 0)
    face(c.white, top, left, crease, crease, left, tip)
    face('#f1ffff', top, crease, right, crease, tip, right)
    face(c.saffron, point(0.069, 0.395, -tau / 10), point(0.069, 0.395, tau / 10), [0, 0.47, 0])
    face(c.verdigris, point(0.028, -0.028, 0), point(0.028, -0.028, tau / 5), top)
    if (i % 2 === 1) {
      face(
        c.verdigris,
        [0, 0.04, 0],
        point(0.162, 0.183, -0.51),
        point(0.304, 0.28, 0),
        [0, 0.04, 0],
        point(0.304, 0.28, 0),
        point(0.148, 0.131, 0.48),
      )
    }
  }
  const geo = new BufferGeometry()
  geo.setAttribute('position', new Float32BufferAttribute(vertices, 3))
  geo.setAttribute('color', new Float32BufferAttribute(colors, 3))
  geo.computeVertexNormals()
  return geo
}

function channels(b: Blocks, room: RoomGroup, t: number) {
  for (const path of room.gutters) {
    let passed = 0
    const first = path[0]
    if (!first) continue
    // Horizontal channels have a travel time too. The south drain opens
    // after the two branches have met at the treadle.
    const start = first.z < -6 ? 0.08 : first.z >= 5 ? 2.14 : 1.1
    for (let i = 1; i < path.length; i++) {
      const from = path[i - 1]!,
        to = path[i]!
      const len = distance(from, to)
      const fill = Math.min(len, (t - start) * 9 - passed)
      if (fill <= 0 || len <= 0) break
      b.push(from.x, from.y + 0.008, from.z, bearing(from, to))
      b.line(c.verdigris, 0, 0, 0, fill, 0, 0.154)
      for (let j = 0; j < len; j++) {
        const z = (t * 2.36 + j + passed) % len
        if (z > fill) continue
        b.put('gem', c.steam, Math.sin(j * 4) * 0.038, 0.014, z, 0.056, 0.025, 0.32, 0, 0, 0, 'solid')
      }
      b.pop()
      passed += len
    }
  }
}

function shower(b: Blocks, t: number) {
  for (let i = 0; i < 495; i++) {
    const x = noise(i) * 28 - 14,
      z = noise(i + 512) * 20 - 10
    const u = (t * 1.37 + noise(i + 1024)) % 1
    const h = (1 - u) * 8
    const spread = ease((t - 0.045 * (z + 10) - Math.abs(x) * 0.041) * 2.3)
    if (spread <= 0) continue
    const length = spread * (0.42 + noise(i + 1640) * 0.87)
    b.put('gem', i % 3 ? c.steam : c.verdigris, x + h * 0.13, h, z, 0.035, length, 0.032, 0, -0.1, -0.13, 'rain')
    if (u > 0.88 && i % 2 && Math.abs(x) < 11 && Math.abs(z) < 8) {
      const d = (1 - u) * 3
      b.put('ring', c.steam, x, 0.043, z, d, 1, d, 0, 0, 0, 'rain')
    }
  }
  // At the first crack of the seam, strands of water flay out from the loom.
  if (t < 1.24) {
    for (let i = -18; i <= 18; i++) {
      const u = clamp((t - 0.016 * Math.abs(i)) / 0.91)
      const size = Math.sin(u * Math.PI)
      b.put(
        'gem',
        i % 2 ? c.verdigris : c.steam,
        i * (0.2 + u * 0.47),
        mix(2.5, 0, u * u),
        -8 + u * 11 * noise(i),
        0.27 * size,
        0.24 * size,
        5 * size,
        i * 0.047,
        0.2,
        0,
        'ghost',
      )
    }
  }
}

export class Rain {
  readonly flowers: InstancedMesh
  private pose = new Object3D()
  constructor(room: RoomGroup, press: Press) {
    const paint = press.material('flower').clone()
    paint.vertexColors = true
    this.flowers = new InstancedMesh(flower(), paint, room.cups.length)
    this.flowers.instanceMatrix.setUsage(DynamicDrawUsage)
    this.flowers.frustumCulled = false
  }

  draw(b: Blocks, room: RoomGroup, t: number, wetCup: V) {
    const mesh = this.flowers
    mesh.visible = t > 0 && room.cups.length > 0
    if (t <= 0) return
    channels(b, room, t)
    shower(b, t)
    mesh.count = 0
    const pose = this.pose
    for (let i = 0; i < room.cups.length; i++) {
      const cup = room.cups[i]!
      const seed = noise(i)
      const age = t - (0.56 + (cup.z + 9) * 0.106 + 0.42 * seed)
      if (age <= 0) continue
      const firstCup = cup.x === wetCup.x && cup.z === wetCup.z
      const size = firstCup ? 2.35 : 0.86 + 0.39 * seed
      const s = size * ease((age - 0.12) / 0.51)
      const h = size * ease(age / 0.45)
      if (h < 0.001) continue
      if (firstCup) {
        b.halo(c.verdigris, cup.x, cup.y + h * 0.35, cup.z, s * 1.35)
        const ripple = age % 1.8
        const d = 1.1 + ripple
        b.put('ring', c.steam, cup.x, 0.045, cup.z, d, 1, d, 0, 0, 0, 'aura')
      }
      pose.position.set(cup.x, cup.y, cup.z)
      pose.scale.set(0.055 + s, h, 0.055 + s)
      pose.rotation.set(0.17 * Math.cos(i + t * 1.7), i * 4, 0.17 * Math.sin(cup.z + t * 2.4))
      pose.updateMatrix()
      mesh.setMatrixAt(mesh.count++, pose.matrix)
    }
    mesh.instanceMatrix.needsUpdate = true
  }

  dispose() {
    this.flowers.removeFromParent()
    this.flowers.geometry.dispose()
    if (!Array.isArray(this.flowers.material)) this.flowers.material.dispose()
    this.flowers.dispose()
  }
}
