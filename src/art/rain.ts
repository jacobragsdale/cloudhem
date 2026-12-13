import {
  BufferGeometry,
  Color,
  DoubleSide,
  DynamicDrawUsage,
  Float32BufferAttribute,
  InstancedMesh,
  MeshBasicMaterial,
  Object3D,
} from 'three'
import type { RoomGroup, V } from '../shared'
import { Blocks, bearing, clamp, distance, ease, mix, noise, tau } from './blocks'
import { ink as c } from './print'

// A translucent, folded corolla with opaque stamens. Keep the leaves
// first and heart last so the whole flower can share a single draw call.
function flower() {
  const vertices: number[] = []
  const colors: number[] = []
  type Point = [number, number, number]
  function face(color: string, alpha: number, ...points: Point[]) {
    const rgb = new Color(color)
    for (const v of points) {
      vertices.push(...v)
      colors.push(rgb.r, rgb.g, rgb.b, alpha)
    }
  }
  const top: Point = [0, 0.34, 0]
  function point(a: number, r: number, h: number): Point {
    return [r * Math.sin(a), h, r * Math.cos(a)]
  }
  for (let i = 0; i < 5; i++) {
    const a = (i * tau) / 5
    face(c.jade, 0.96, point(a, 0.026, -0.04), point(a + tau / 5, 0.026, -0.04), top)
    if (i % 2) {
      face(c.jade, 0.82, [0, 0.04, 0], point(a - 0.5, 0.16, 0.18), point(a, 0.26, 0.32))
      face(c.verdigris, 0.57, [0, 0.04, 0], point(a, 0.26, 0.32), point(a + 0.38, 0.15, 0.126))
    }
  }
  for (let i = 0; i < 5; i++) {
    const a = (i * tau) / 5
    const tip = point(a, 0.249, 0.487)
    const crease = point(a, 0.142, 0.389)
    const left = point(a - 0.518, 0.158, 0.436)
    const right = point(a + 0.518, 0.158, 0.436)
    face(c.verdigris, 0.86, top, left, crease, crease, left, tip)
    face(c.jade, 0.75, top, crease, right, crease, tip, right)
    face(c.steam, 0.87, crease, point(a - 0.093, 0.15, 0.403), tip)
  }
  for (let i = 0; i < 5; i++) {
    const a = (i * tau) / 5
    const left = point(a, 0.099, 0.451),
      right = point(a + tau / 5, 0.099, 0.451)
    face(c.saffron, 1, top, left, right)
    face(i % 2 ? c.paleGold : c.saffron, 1, left, right, [0, 0.556, 0])
  }
  const geo = new BufferGeometry()
  geo.setAttribute('position', new Float32BufferAttribute(vertices, 3))
  geo.setAttribute('color', new Float32BufferAttribute(colors, 4))
  return geo
}

function channels(b: Blocks, room: RoomGroup, t: number) {
  for (const path of room.gutters) {
    const first = path[0]
    if (!first) continue
    // The two upper branches reach the bed and wheel before the southern
    // runs take over. Accumulate length so the crest also turns corners.
    const start = first.z < -6 ? 0.19 : first.z >= 5 ? 2.42 : 1.31
    let passed = 0
    for (let i = 1; i < path.length; i++) {
      const from = path[i - 1]!,
        to = path[i]!
      const len = distance(from, to)
      if (!len) continue
      const fill = Math.min(len, (t - start) * 9.5 - passed)
      if (fill <= 0) break
      const slope = (to.y - from.y) / len
      b.push(from.x, from.y + 0.012, from.z, bearing(from, to), -Math.atan(slope))
      b.line(c.cyan, 0, 0, 0, fill, 0, 0.163)
      b.line(c.cyan, 0, 0, 0, fill, 0.003, 0.321, 'aura')
      if (fill < len) {
        b.put('gem', c.white, 0, 0.06, fill, 0.39, 0.22, 0.54, 0, 0, 0, 'solid')
        b.halo(c.cyan, 0, 0.11, fill, 1.74)
      }
      for (let j = 0; j < len; j++) {
        const z = (t * 2.36 + j + passed) % len
        if (z > fill) continue
        b.put('gem', c.white, Math.sin(j * 4) * 0.038, 0.019, z, 0.058, 0.03, 0.38, 0, 0, 0, 'solid')
        b.halo(c.cyan, 0, 0.04, z, 0.98 + 0.22 * Math.sin(j + t * 4))
      }
      b.pop()
      passed += len
    }
  }
}

const drops = Array.from({ length: 510 }, (_, i) => ({
  x: noise(i) * 28 - 14,
  z: noise(i + 512) * 20 - 10,
  speed: 1.25 + 0.41 * noise(i + 358),
  delay: noise(i + 1024),
  streak: 0.48 + noise(i + 1640) * 0.88,
  hue: i % 3 ? c.cyan : c.steam,
}))

function shower(b: Blocks, t: number) {
  for (const { x, z, speed, delay, streak, hue } of drops) {
    const age = t - 0.046 * (z + 10) - Math.abs(x) * 0.04
    if (age <= 0) continue
    const u = (age * speed + delay) % 1
    const h = (1 - u) * 8
    const length = ease(age * 2.5) * streak
    b.put('gem', hue, x + h * 0.13, h, z, 0.042, length, 0.04, 0, 0, -0.13, 'rain')
    // The next drop is already high above when the previous one hits.
    if (u < 0.21 && age > 0.18 && Math.abs(x) < 12 && Math.abs(z) < 8) {
      const d = 0.08 + u * 1.81
      b.put('ring', c.steam, x, 0.049, z, d, 1, d, 0, 0, 0, 'rain')
      if (u < 0.087) {
        b.halo(c.cyan, x, 0.07, z, 0.64 - u * 4)
        b.put('gem', c.white, x, 0.113, z, 0.079, 0.29, 0.072, 0, 0, 0.26, 'solid')
      }
    }
  }
  if (t < 1.24) {
    for (let i = -18; i <= 18; i++) {
      const u = clamp((t - 0.016 * Math.abs(i)) / 0.91)
      const size = Math.sin(u * Math.PI)
      b.put(
        'gem',
        i % 2 ? c.cyan : c.steam,
        i * (0.2 + u * 0.47),
        mix(2.5, 0, u * u),
        -8 + u * 11 * noise(i),
        0.22 * size,
        0.21 * size,
        4 * size,
        i * 0.047,
        0.2,
        0,
        'ghost',
      )
    }
  }
}

function spring(b: Blocks, t: number, scale: number, rim: number) {
  const ripple = t % 1.8
  const d = 1.23 + ripple
  b.put('ring', c.cyan, 0, 0.048, 0, d, 1, d, 0, 0, 0, 'aura')
  b.push(0, rim, 0, 0, 0, 0, scale)
  b.halo(c.paleGold, 0, 0.51, 0, 0.98)
  for (let i = 0; i < 10; i++) {
    const a = (i * tau) / 10 + t * 0.45
    const x = 0.27 * Math.sin(a),
      z = 0.27 * Math.cos(a)
    b.put('gem', i % 2 ? c.verdigris : c.paleGold, x, 0.345, z, 0.138, 0.144, 0.305, a, -0.45, 0, 'ghost')
    const u = (t * 0.65 + noise(i)) % 1
    b.put('gem', c.paleGold, x * 1.35, 0.34 + u * 0.72, z * 1.35, 0.031, 0.107 * (1 - u), 0.031, 0, 0, 0, 'solid')
  }
  b.pop()
}

export class Rain {
  readonly flowers: InstancedMesh<BufferGeometry, MeshBasicMaterial>
  private pose = new Object3D()
  constructor(room: RoomGroup) {
    const paint = new MeshBasicMaterial({
      vertexColors: true,
      transparent: true,
      side: DoubleSide,
      forceSinglePass: true,
      depthWrite: false,
    })
    this.flowers = new InstancedMesh(flower(), paint, room.cups.length)
    this.flowers.instanceMatrix.setUsage(DynamicDrawUsage)
    this.flowers.frustumCulled = false
    this.flowers.renderOrder = 4
  }

  draw(b: Blocks, room: RoomGroup, t: number, wetCup: V) {
    const mesh = this.flowers
    mesh.count = 0
    mesh.visible = t > 0
    if (t <= 0) return
    channels(b, room, t)
    shower(b, t)
    const pose = this.pose
    for (let i = 0; i < room.cups.length; i++) {
      const cup = room.cups[i]!
      const seed = noise(i)
      const age = t - (0.65 + (cup.z + 9) * 0.113 + 0.42 * seed)
      if (age <= 0) continue
      const firstCup = distance(cup, wetCup) < 0.01
      const size = firstCup ? 2.86 : 0.72 + 0.293 * seed
      const s = size * ease((age - 0.16) / 0.55)
      const h = size * ease(age / 0.47)
      if (h < 0.001) continue
      b.halo(c.verdigris, cup.x, cup.y + h * 0.46, cup.z, s * (0.77 + 0.16 * Math.sin(i + t * 3)))
      if (firstCup) {
        b.push(cup.x, 0, cup.z)
        spring(b, age, s, cup.y)
        b.pop()
      }
      pose.position.set(cup.x, cup.y, cup.z)
      pose.scale.set(0.041 + s, h, 0.041 + s)
      pose.rotation.set(0.145 * Math.cos(i + t * 1.7), i * 4, 0.116 * Math.sin(cup.z + t * 2.4))
      pose.updateMatrix()
      mesh.setMatrixAt(mesh.count++, pose.matrix)
    }
    mesh.instanceMatrix.needsUpdate = true
  }

  dispose() {
    this.flowers.removeFromParent()
    this.flowers.geometry.dispose()
    this.flowers.material.dispose()
    this.flowers.dispose()
  }
}
