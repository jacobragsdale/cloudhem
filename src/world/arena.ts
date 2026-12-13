import { WHEEL, type Arena, type V } from '../shared'
import { bed, edges } from './layout'

const epsilon = 1e-8
const { left, right, top, bottom } = bed
const corners = [left, right].flatMap(x => [top, bottom].map(z => ({ x, z })))
const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(max, n))

// Correct a start slightly inside a wall (e.g. after actor separation).
function separate(p: V, r: number): V {
  let { x, z } = p
  for (const edge of edges) {
    const overlap = r - edge.distance({ x, z })
    if (overlap > 0) {
      x += overlap * edge.nx
      z += overlap * edge.nz
    }
  }

  function push(cx: number, cz: number, radius: number) {
    const dx = x - cx, dz = z - cz
    const d = Math.hypot(dx, dz)
    if (d >= radius) return
    x = cx + (d ? dx / d : 1) * radius
    z = cz + (d ? dz / d : 0) * radius
  }
  push(WHEEL.at.x, WHEEL.at.z, WHEEL.radius + r)
  const bx = clamp(x, left, right), bz = clamp(z, top, bottom)
  if (x === bx && z === bz) {
    const d = Math.min(x - left, right - x, z - top, bottom - z)
    if (d === x - left) x = left - r
    else if (d === right - x) x = right + r
    else if (d === z - top) z = top - r
    else z = bottom + r
  } else {
    push(bx, bz, r)
  }
  return { x, z }
}

// Cast the centre against inset walls and expanded obstacles. The bed has
// straight faces joined by quarter circles, so discs can round its corners.
function sweep(from: V, delta: V, radius: number, slide = true): V {
  let { x, z } = separate(from, radius)
  let dx = delta.x, dz = delta.z
  for (let pass = 0; pass < 4; pass++) {
    const speed2 = dx * dx + dz * dz
    if (speed2 < epsilon * epsilon) break
    let time = 1, nx = 0, nz = 0

    function contact(t: number, ux: number, uz: number) {
      if (t < -epsilon || t >= time || dx * ux + dz * uz >= -epsilon) return
      time = Math.max(0, t)
      nx = ux
      nz = uz
    }

    function circle(c: V, r: number) {
      const ox = x - c.x, oz = z - c.z
      const dot = ox * dx + oz * dz
      if (dot >= 0 || !r) return
      const discriminant = dot * dot - speed2 * (ox * ox + oz * oz - r * r)
      if (discriminant <= 0) return
      const t = (-dot - Math.sqrt(discriminant)) / speed2
      contact(t, (ox + t * dx) / r, (oz + t * dz) / r)
    }

    for (const edge of edges) {
      const speed = dx * edge.nx + dz * edge.nz
      if (speed < -epsilon) contact((radius - edge.distance({ x, z })) / speed, edge.nx, edge.nz)
    }
    circle(WHEEL.at, WHEEL.radius + radius)
    if (dx) {
      const t = ((dx > 0 ? left - radius : right + radius) - x) / dx
      const hit = z + t * dz
      if (hit >= top && hit <= bottom) contact(t, -Math.sign(dx), 0)
    }
    if (dz) {
      const t = ((dz > 0 ? top - radius : bottom + radius) - z) / dz
      const hit = x + t * dx
      if (hit >= left && hit <= right) contact(t, 0, -Math.sign(dz))
    }
    for (const corner of corners) circle(corner, radius)

    x += time * dx
    z += time * dz
    if (!slide || time === 1) break
    // Spend the rest of the step along the tangent, including at bevels.
    const inward = dx * nx + dz * nz
    dx = (dx - inward * nx) * (1 - time)
    dz = (dz - inward * nz) * (1 - time)
  }
  return { x, z }
}

function clear(a: V, b: V): boolean {
  // Convex roof, so endpoint containment suffices.
  if (edges.some(edge => edge.distance(a) < -epsilon || edge.distance(b) < -epsilon)) return false
  const dx = b.x - a.x, dz = b.z - a.z
  const ox = WHEEL.at.x - a.x, oz = WHEEL.at.z - a.z
  const t = clamp((ox * dx + oz * dz) / (dx * dx + dz * dz || 1), 0, 1)
  if ((ox - t * dx) ** 2 + (oz - t * dz) ** 2 <= WHEEL.radius ** 2 + epsilon) return false

  // Intersect the segment's parameter interval with both bed slabs.
  let near = 0, far = 1
  function misses(start: number, travel: number, lo: number, hi: number) {
    if (!travel) return start < lo || start > hi
    const u = (lo - start) / travel, v = (hi - start) / travel
    near = Math.max(near, Math.min(u, v))
    far = Math.min(far, Math.max(u, v))
    return near > far
  }
  return misses(a.x, dx, left, right) || misses(a.z, dz, top, bottom)
}

export const arena: Arena = {
  sweep, clear,
  cast: (from, delta, radius) => sweep(from, delta, radius, false),
}
