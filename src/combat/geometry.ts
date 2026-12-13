import type { V } from '../shared'

export function offset(a: V, b: V): V {
  return { x: b.x - a.x, z: b.z - a.z }
}

export function along(a: V, dir: V, distance: number): V {
  return { x: a.x + dir.x * distance, z: a.z + dir.z * distance }
}

export function scale(v: V, n: number): V {
  return { x: v.x * n, z: v.z * n }
}

export function dot(a: V, b: V): number {
  return a.x * b.x + a.z * b.z
}

export function length(v: V): number {
  return Math.hypot(v.x, v.z)
}

export function unit(v: V): V {
  const n = length(v)
  return n ? scale(v, 1 / n) : v
}

export function distanceToSegment(p: V, a: V, b: V): number {
  const ab = offset(a, b)
  const ap = offset(a, p)
  const t = Math.min(1, Math.max(0, dot(ap, ab) / (dot(ab, ab) || 1)))
  return length(along(ap, ab, -t))
}

// Avoid a one-tick tail when counting down exact multiples of the fixed step.
export function countdown(time: number, dt: number): number {
  return time - dt < 1e-9 ? 0 : time - dt
}
