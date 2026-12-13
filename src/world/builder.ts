import {
  BoxGeometry, BufferGeometry, CircleGeometry, Color, CylinderGeometry, DodecahedronGeometry,
  Float32BufferAttribute, Group, InstancedMesh, LatheGeometry, Matrix4, Mesh, Object3D,
  OctahedronGeometry, RingGeometry, Vector2, Vector3,
} from 'three'
import type { Surface, WorldOptions } from '../shared'

export type Point = { x: number; y: number; z: number }
export type Builder = ReturnType<typeof builder>

// A folded, pointed blade. The centre ridge catches a different band of moonlight.
function blade() {
  const geometry = new BufferGeometry()
  const tip = [0, 0.68, 1], ridge = [0, 0.77, 0.43], foot = [0, 0, 0]
  const l = [-0.5, 0.46, 0.49], r = [0.5, 0.46, 0.49]
  geometry.setAttribute('position', new Float32BufferAttribute([
    ...foot, ...l, ...ridge, ...ridge, ...l, ...tip,
    ...foot, ...ridge, ...r, ...ridge, ...tip, ...r,
  ], 3))
  geometry.computeVertexNormals()
  return geometry
}

// Two opposite chips expose the darker stone, echoing the broken sky ring.
function chaliceLip() {
  const lip = new RingGeometry(0.77, 1, 10).rotateX(-Math.PI / 2)
  const triangles = lip.index!.array
  lip.setIndex([...triangles.slice(6, 30), ...triangles.slice(36)])
  return lip
}

export function primitives() {
  return {
    box: new BoxGeometry(),
    disc: new CylinderGeometry(1, 1, 1, 40),
    patch: new CircleGeometry(1, 10).rotateX(-Math.PI / 2),
    peg: new CylinderGeometry(1, 1, 1, 8),
    stone: new DodecahedronGeometry(1),
    gem: new OctahedronGeometry(1),
    blade: blade(),
    ring: new RingGeometry(0.94, 1, 48).rotateX(-Math.PI / 2),
    arc: new RingGeometry(0.88, 1, 24, 1, -1.22, 2.44),
    lip: chaliceLip(),
    bowl: new LatheGeometry([
      new Vector2(0.64, 0), new Vector2(0.49, 0.31), new Vector2(1, 0.78),
      new Vector2(1, 1), new Vector2(0.76, 1), new Vector2(0.68, 0.66),
    ], 10),
  }
}

// Batch by primitive and surface, in the local coordinates of one moving part.
// Keep ownership here so disposal never traverses meshes attached by Art.
export function builder(group: Group, material: WorldOptions['material'], shapes: ReturnType<typeof primitives>) {
  const batches = new Map<string, { geometry: BufferGeometry; ink: Surface; transforms: Matrix4[]; tones: number[] }>()
  const instances: InstancedMesh[] = []
  const geometry = new Set<BufferGeometry>()
  const transform = new Object3D()

  function add(shape: keyof typeof shapes, ink: Surface, tone = 1) {
    const key = shape + '-' + ink
    let batch = batches.get(key)
    if (!batch) {
      batch = { geometry: shapes[shape], ink, transforms: [], tones: [] }
      batches.set(key, batch)
    }
    transform.updateMatrix()
    batch.transforms.push(transform.matrix.clone())
    batch.tones.push(tone)
  }

  function part(shape: keyof typeof shapes, ink: Surface, x: number, y: number, z: number,
    w: number, h: number, d: number, yaw = 0, tone = 1, pitch = 0, roll = 0) {
    transform.position.set(x, y, z)
    transform.scale.set(w, h, d)
    transform.rotation.set(pitch, yaw, roll, 'YXZ')
    add(shape, ink, tone)
  }

  function box(ink: Surface, x: number, y: number, z: number,
    w: number, h: number, d: number, yaw = 0, tone = 1) {
    part('box', ink, x, y, z, w, h, d, yaw, tone)
  }

  function disc(ink: Surface, x: number, y: number, z: number, radius: number, height: number, tone = 1) {
    part('disc', ink, x, y, z, radius, height, radius, 0, tone)
  }

  function ring(ink: Surface, x: number, y: number, z: number, radius: number, tone = 1) {
    part('ring', ink, x, y, z, radius, 1, radius, 0, tone)
  }

  const up = new Vector3(0, 1, 0)
  function rod(ink: Surface, a: Point, b: Point, radius: number, tone = 1) {
    const direction = new Vector3(b.x - a.x, b.y - a.y, b.z - a.z)
    transform.position.set((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2)
    transform.scale.set(radius, direction.length(), radius)
    transform.quaternion.setFromUnitVectors(up, direction.normalize())
    add('peg', ink, tone)
  }

  function mesh(shape: BufferGeometry, ink: Surface) {
    geometry.add(shape)
    group.add(new Mesh(shape, material(ink)))
  }

  function finish() {
    const color = new Color()
    for (const [name, batch] of batches) {
      const mesh = new InstancedMesh(batch.geometry, material(batch.ink), batch.transforms.length)
      mesh.name = name
      const tint = batch.tones.some(value => value !== 1)
      batch.transforms.forEach((matrix, i) => {
        mesh.setMatrixAt(i, matrix)
        if (tint) mesh.setColorAt(i, color.setScalar(batch.tones[i]!))
      })
      group.add(mesh)
      instances.push(mesh)
    }
    batches.clear()
  }

  function dispose() {
    for (const mesh of instances) mesh.dispose()
    for (const shape of geometry) shape.dispose()
    group.clear()
  }

  return { box, disc, ring, part, rod, mesh, finish, dispose }
}

// Deterministic variation keeps the same broken stones and plants across replays.
export function noise(seed: number) {
  const v = Math.sin(seed * 47.27 + 8.3) * 13457.37
  return v - Math.floor(v)
}

export function moss({ part }: Builder, x: number, y: number, z: number, size: number, seed: number) {
  for (let i = 0; i < 4; i++) {
    const s = size * (0.35 + 0.48 * noise(seed + i))
    const a = i * 2.4 + seed
    part('stone', 'leaf', x + Math.sin(a) * s, y, z + Math.cos(a) * s,
      s, s * 0.54, s * 0.76, a, 0.7 + noise(seed - i) * 1.35)
  }
}

export function fern({ part }: Builder, x: number, y: number, z: number, size: number, seed: number) {
  for (let i = 0; i < 9; i++) {
    const a = seed + i * 2.4
    const length = size * (0.56 + 0.54 * noise(seed + i))
    part('blade', 'leaf', x, y, z, length * 0.45, length * (0.72 + i * 0.14),
      length * (1.1 - i * 0.09), a, 1 + 1.65 * noise(seed - i))
  }
}
