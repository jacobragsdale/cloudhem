import { BED, ROOF, type Shutter, type V } from '../shared'

export const halfWidth = ROOF.width / 2
export const halfDepth = ROOF.depth / 2
const cut = 2.5
const x = halfWidth, z = halfDepth
export const outline: V[] = [
  { x: -x + cut, z: -z }, { x: x - cut, z: -z },
  { x, z: -z + cut }, { x, z: z - cut },
  { x: x - cut, z }, { x: -x + cut, z },
  { x: -x, z: z - cut }, { x: -x, z: -z + cut },
]

export const edges = outline.map((a, i) => {
  const b = outline[(i + 1) % outline.length]!
  const dx = b.x - a.x, dz = b.z - a.z
  const length = Math.hypot(dx, dz)
  // Positive signed distance on the walkable side.
  const nx = -dz / length, nz = dx / length
  const distance = (p: V) => nx * (p.x - a.x) + nz * (p.z - a.z)
  return { a, b, nx, nz, length, distance }
})

export const bed = {
  left: BED.at.x - BED.width / 2, right: BED.at.x + BED.width / 2,
  top: BED.at.z - BED.depth / 2, bottom: BED.at.z + BED.depth / 2,
}

export const wetRadius = 0.38
export const wetCup = { x: -10.5, z: 1.6 }
export const entrances: readonly Shutter[] = [
  { side: 'west', at: { x: 1 - x, z: 0 }, incoming: null, remaining: 0 },
  { side: 'east', at: { x: x - 1, z: 0 }, incoming: null, remaining: 0 },
  { side: 'north', at: { x: 0, z: 1 - z }, incoming: null, remaining: 0 },
]
