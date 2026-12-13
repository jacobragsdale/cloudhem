import {
  BoxGeometry, BufferGeometry, CircleGeometry, Color, CylinderGeometry, DodecahedronGeometry,
  Group, InstancedMesh, LatheGeometry, Matrix4, Mesh, Object3D, RingGeometry, Vector2, Vector3,
} from 'three'
import type { Surface, WorldOptions } from '../shared'

export type Point = { x: number; y: number; z: number }
export type Builder = ReturnType<typeof builder>

// Batch by primitive and ink, in the local coordinates of one moving part.
// Keep ownership here so disposal never traverses meshes attached by Art.
export function primitives() {
  return {
    box: new BoxGeometry(),
    disc: new CylinderGeometry(1, 1, 1, 32),
    patch: new CircleGeometry(1, 10).rotateX(-Math.PI / 2),
    peg: new CylinderGeometry(1, 1, 1, 8),
    stone: new DodecahedronGeometry(1),
    ring: new RingGeometry(0.92, 1, 40).rotateX(-Math.PI / 2),
    lip: new RingGeometry(0.84, 1, 10).rotateX(-Math.PI / 2),
    bowl: new LatheGeometry([
      new Vector2(0.57, 0), new Vector2(1, 0.84), new Vector2(1, 1), new Vector2(0.77, 1),
      new Vector2(0.72, 0.7),
    ], 10),
  }
}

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
    w: number, h: number, d: number, yaw = 0, tone = 1) {
    transform.position.set(x, y, z)
    transform.scale.set(w, h, d)
    transform.rotation.set(0, yaw, 0)
    add(shape, ink, tone)
  }

  function box(ink: Surface, x: number, y: number, z: number,
    w: number, h: number, d: number, yaw = 0, tone = 1) {
    part('box', ink, x, y, z, w, h, d, yaw, tone)
  }

  function disc(ink: Surface, x: number, y: number, z: number, radius: number, height: number) {
    part('disc', ink, x, y, z, radius, height, radius)
  }

  function ring(ink: Surface, x: number, y: number, z: number, radius: number) {
    part('ring', ink, x, y, z, radius, 1, radius)
  }

  const up = new Vector3(0, 1, 0)
  function rod(ink: Surface, a: Point, b: Point, radius: number) {
    const direction = new Vector3(b.x - a.x, b.y - a.y, b.z - a.z)
    transform.position.set((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2)
    transform.scale.set(radius, direction.length(), radius)
    transform.quaternion.setFromUnitVectors(up, direction.normalize())
    add('peg', ink)
  }

  function mesh(shape: BufferGeometry, ink: Surface) {
    geometry.add(shape)
    group.add(new Mesh(shape, material(ink)))
  }

  function finish() {
    const sky = new Color(0.61, 0.71, 1.52)
    const color = new Color()
    for (const [name, batch] of batches) {
      const mesh = new InstancedMesh(batch.geometry, material(batch.ink), batch.transforms.length)
      mesh.name = name
      const tint = batch.tones.some(value => value !== 1)
      batch.transforms.forEach((matrix, i) => {
        mesh.setMatrixAt(i, matrix)
        if (tint) {
          color.setScalar(batch.tones[i]!)
          if (batch.ink === 'cloud') color.multiply(sky)
          mesh.setColorAt(i, color)
        }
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
