import { BED, ROOF, TAILOR_HP, THREAD_LIFETIME, WHEEL, type Frame, type GameEvent, type Thread, type V } from '../shared'
import { Blocks, bearing, clamp, distance, ease, mix, noise, tau } from './blocks'
import { ink as c } from './print'

function silk(b: Blocks, thread: Thread, time: number) {
  const { a, b: end, remaining } = thread
  const taut = clamp(1 - remaining / THREAD_LIFETIME)
  const length = distance(a, end)
  b.push(a.x, 0.25, a.z, bearing(a, end))
  const width = 0.095 - 0.033 * ease((taut - 0.66) * 3)
  b.line(c.black, 0, 0, 0, length, 0, width + 0.095)
  b.line(c.saffron, 0, 0, 0, length, 0.007, width * 3.6, 'aura')
  b.line(c.saffron, 0, 0, 0, length, 0.011, width * 1.92, 'ghost')
  // One ordered batch, above the actors but beneath the five sockets.
  b.line(c.saffron, 0, 0, 0, length, 0.014, width * 1.48, 'flare')
  b.line(c.paleGold, 0, 0, 0, length, 0.014, width, 'flare')
  b.line(c.white, 0, 0, 0, length, 0.014, width * 0.41, 'flare')
  for (const z of [0, length]) {
    b.halo(c.saffron, 0, 0.08, z, 1.03)
    b.put('gem', c.white, 0, 0.03, z, 0.24, 0.27, 0.26, 0, 0, 0, 'flare')
    b.put('ring', c.saffron, 0, 0.022, z, 0.42, 1, 0.42, 0, 0, 0, 'flare')
  }
  const glint = (time * 1.9) % 1
  b.halo(c.paleGold, 0, 0.055, glint * length, 0.96)
  for (let i = 0; i < 19; i++) {
    const u = (time * 1.9 + noise(i)) % 1
    const h = (i === 0 ? 0.24 : 0.13 * taut) * Math.sin(u * Math.PI)
    b.put(
      'gem',
      c.paleGold,
      (i % 2 ? 1 : -1) * u * taut * 0.38,
      u * taut * 0.34,
      noise(i + 28) * length,
      h * 0.48,
      h,
      h * 1.8,
      i * 0.14,
      0,
      0,
      'solid',
    )
  }
  b.pop()
}

// Pick open patches of stone once, before the gems bounce. Upright
// guardians hide the floor to their north in the orthographic view.
function spillSites(frame: Frame, at: V) {
  const sites: V[] = []
  const spokes = 24
  const clearance = 0.55
  for (let i = 0; i < TAILOR_HP; i++) {
    let best = -Infinity
    let site = at
    // Try a wider bounce if the first ring is crowded.
    for (let j = 0; j < 2 * spokes; j++) {
      const a = (i * tau) / TAILOR_HP + 0.16 + (j * tau) / spokes
      const d = (j < spokes ? 1.34 : 2.15) + 0.45 * noise(i + j)
      const x = at.x + Math.cos(a) * d
      const z = at.z + Math.sin(a) * d
      const edge = ROOF.width / 2 - Math.abs(x)
      const end = ROOF.depth / 2 - Math.abs(z)
      let gap = Math.min(
        Math.min(edge, end, (edge + end - 2.5) * Math.SQRT1_2) - 0.65,
        Math.max(Math.abs(x - BED.at.x) - BED.width / 2, Math.abs(z - BED.at.z + 0.46) - BED.depth / 2 - 0.46),
        Math.hypot(x - WHEEL.at.x, z - WHEEL.at.z + 0.35) - WHEEL.radius - 0.35,
        Math.hypot(x - frame.cup.at.x, z - frame.cup.at.z + 0.4) - 0.8,
      )
      for (const actor of frame.actors) {
        const fallen = actor.kind === 'tailor'
        const dx = fallen ? actor.facing.x * 1.32 : 0
        const dz = fallen ? actor.facing.z * 1.32 : -actor.radius
        gap = Math.min(gap, Math.hypot(x - actor.pos.x - dx, z - actor.pos.z - dz) - actor.radius - 0.32)
      }
      for (const other of sites) gap = Math.min(gap, Math.hypot(x - other.x, z - other.z) - 0.54)
      const score = gap - (j >= spokes ? 0.18 : 0)
      if (score > best) {
        best = score
        site = { x, z }
        if (best >= clearance) break
      }
    }
    sites.push(site)
  }
  return sites
}

function spill(b: Blocks, at: V, sites: V[], age: number) {
  const travel = clamp(age * 2.1) ** 0.64
  const hop = Math.abs(Math.sin((age + 0.09) * 12)) * (1 - clamp(age / 0.68))
  for (const site of sites) {
    const a = bearing(at, site)
    const x = at.x + (site.x - at.x) * travel,
      z = at.z + (site.z - at.z) * travel
    b.put('disc', c.black, x, 0.046, z, 0.36, 1, 0.31, 0, 0, 0, 'shadow')
    b.halo(c.verdigris, x, 0.173 + hop, z, 0.92)
    b.put('gem', c.jade, x, 0.14 + hop, z, 0.37, 0.32, 0.36, a, hop * 7)
    b.put('gem', c.verdigris, x, 0.197 + hop, z, 0.316, 0.31, 0.286, a, hop * 7, 0, 'solid')
    b.put('gem', c.white, x - 0.028, 0.263 + hop, z + 0.024, 0.106, 0.15, 0.112, a, hop * 7, 0, 'solid')
  }
}

function snap(b: Blocks, a: V, end: V, u: number) {
  const len = distance(a, end)
  const size = (1 - u) ** 2
  b.push(a.x, 0.28, a.z, bearing(a, end))
  const z = len * ease(u * 1.45)
  b.halo(c.saffron, 0, 0.02, z, 2.35 * size)
  b.put('gem', c.white, 0, 0.02, z, 1.36 * size, 0.124, 0.16, 0, 0, 0, 'flare')
  b.put('gem', c.paleGold, 0, 0.02, z, 0.196, 0.14, 2.01 * size, 0, 0, 0, 'flare')
  b.put('gem', c.paleGold, 0, 0, len / 2, 0.92 * size, 0.52 * size, len, 0, 0, 0, 'ghost')
  b.put('gem', c.white, 0, 0.012, len / 2, 0.37 * size, 0.19 * size, len + 0.48, 0, 0, 0, 'flare')
  for (const s of [-1, 1]) {
    b.line(c.paleGold, 0, 0, s * u * 0.48, len * 0.48, 0.21, 0.067 * size)
    b.line(c.white, s * u * 0.48, len * 0.48, 0, len, 0.21, 0.067 * size)
  }
  b.pop()
}

interface Fracture {
  at: V
  angle: number
  time: number
  radius: number
  destroyed: boolean
}

// The flat, newly exposed faces of the two chunks stay parallel to the
// actual thread. Only destroyed machines leave pieces of their casing.
function fracture(b: Blocks, piece: Fracture, u: number) {
  const spread = Math.sqrt(u)
  const scale = 1 - ease(u)
  const r = piece.radius
  b.push(piece.at.x, 0.66 + 0.32 * Math.sin(u * Math.PI) - u * 0.52, piece.at.z, piece.angle)
  for (const s of [-1, 1]) {
    b.push(s * r * (0.28 + spread * 0.84), s * 0.18 * spread, 0, 0, s * u * 2, -s * u, scale * r)
    if (piece.destroyed) {
      b.put('box', c.black, 0, 0, 0, 0.65, 0.71, 1.6)
      b.put('stone', c.slate, s * 0.089, 0.31, 0, 0.88, 0.52, 1.68)
      b.put('box', u < 0.24 ? c.paleGold : c.night, -s * 0.319, 0.11, 0, 0.077, 0.69, 1.49, 0, 0, 0, 'solid')
    }
    for (const v of [-1, 1]) {
      b.put('box', u < 0.43 ? c.violet : c.storm, 0, 0.65, v * 0.23, 0.099, 0.123, 0.64, -s * v * 0.66, 0, 0, 'solid')
    }
    b.pop()
  }
  b.pop()
}

interface Particle {
  x: number
  z: number
  birth: number
  life: number
  color: string
  dir: number
  speed: number
  lift: number
  shard: boolean
}

export class Effects {
  private pool: Particle[] = Array.from({ length: 256 }, () => ({
    x: 0,
    z: 0,
    birth: 0,
    life: 0,
    color: c.white,
    dir: 0,
    speed: 0,
    lift: 0,
    shard: false,
  }))
  private cursor = 0
  private sites: V[] | undefined
  private flashes = new Map<number, number>()
  private fractures: Fracture[] = []
  private cuts: { a: V; b: V; time: number }[] = []
  private kick = { strength: 0, start: 0, angle: 0 }
  private dash: { a: V; b: V; time: number } | null = null

  reset() {
    this.cursor = 0
    this.sites = undefined
    this.flashes.clear()
    this.cuts.length = 0
    this.fractures.length = 0
    this.kick.strength = 0
    this.dash = null
    for (const p of this.pool) p.life = 0
  }

  recoil(time: number) {
    const { start, strength, angle } = this.kick
    const u = clamp((time - start) / 0.18)
    const amp = (1 - u) ** 2 * strength
    return {
      x: (Math.sin(angle) * Math.cos(u * 8) + 0.32 * Math.sin(u * 31)) * amp,
      z: (Math.cos(angle) * Math.cos(u * 8) + 0.35 * Math.cos(u * 41)) * amp,
    }
  }

  flash(id: number, time: number) {
    return clamp(1 - (time - (this.flashes.get(id) ?? -1)) / 0.102)
  }

  private burst(at: V, time: number, color: string, amount: number, shard = false) {
    for (let i = 0; i < amount; i++) {
      const n = this.cursor++
      const p = this.pool[n % this.pool.length]!
      p.x = at.x
      p.z = at.z
      p.birth = time
      p.shard = shard
      p.dir = (tau * (i + noise(n))) / amount
      p.speed = (shard ? 1 : 2) + noise(n + 15) * 4
      p.lift = noise(n + 11) * 6
      p.life = (shard ? 0.47 : 0.15) + noise(n + 35) * 0.21
      p.color = i % 3 ? color : shard ? c.slate : c.white
    }
  }

  consume(events: readonly GameEvent[], time: number, playerYaw: number) {
    const kick = (strength: number, angle: number) => {
      if (time > this.kick.start || strength > this.kick.strength) this.kick = { strength, start: time, angle }
    }
    // Combat emits damage and removal before the snap edge. Match IDs
    // across the entire delivery, including simultaneous final kills.
    for (const e of events) {
      if ((e.type === 'fall' || e.type === 'cancel' || e.type === 'hit') && e.kind !== 'tailor') {
        const snap = events.find((v) => v.type === 'snap' && v.hits.includes(e.id))
        const sliced = snap?.type === 'snap'
        const dead = e.type === 'fall'
        const removed = events.some((v) => v.type === 'fall' && v.id === e.id)
        if (dead || (!removed && (sliced ? e.type === 'hit' : e.type === 'cancel'))) {
          this.fractures.push({
            at: e.at,
            time,
            destroyed: dead,
            angle: sliced ? bearing(snap.a, snap.b) : playerYaw + 0.79,
            radius: e.kind === 'press' ? 1.05 : e.kind === 'reel' ? 0.87 : 0.63,
          })
          this.burst(e.at, time, c.violet, 10)
        }
      }
      switch (e.type) {
        case 'dash':
          this.dash = { a: e.a, b: e.b, time }
          this.burst(e.a, time, c.cyan, 9)
          break
        case 'snap':
          this.cuts.push({ a: e.a, b: e.b, time })
          for (let i = 0; i <= 8; i++) {
            this.burst({ x: mix(e.a.x, e.b.x, i / 8), z: mix(e.a.z, e.b.z, i / 8) }, time, c.paleGold, 3)
          }
          kick(e.hits.length > 1 ? 0.24 : 0.056, bearing(e.a, e.b))
          break
        case 'block':
          this.burst(e.at, time, c.steam, 9)
          break
        case 'hit':
          this.flashes.set(e.id, time)
          this.burst(e.at, time, e.kind === 'tailor' ? c.vermilion : c.saffron, 15)
          kick(e.kind === 'tailor' ? 0.135 : 0.066, playerYaw)
          break
        case 'fall':
          if (e.kind !== 'tailor') this.burst(e.at, time, c.aubergine, 21, true)
          kick(0.115, playerYaw)
          break
        case 'fire':
          if (e.kind === 'press') {
            kick(0.174, 0)
            this.burst(e.at, time, c.night, 22, true)
          } else this.burst(e.at, time, c.vermilion, 7)
          break
        case 'cut':
          this.burst(e.at, time, c.magenta, 8)
          this.burst(e.at, time, c.paleGold, 6)
          break
        case 'heal':
          this.burst(e.at, time, c.verdigris, 24)
          break
        case 'spawn':
          this.burst(e.at, time, c.violet, 10)
          break
        case 'break':
        case 'knot':
          this.burst(e.at, time, c.paleGold, 26)
          kick(0.145, playerYaw)
          break
      }
    }
  }

  draw(b: Blocks, frame: Frame, time: number) {
    for (const [id, start] of this.flashes) if (time - start > 0.11) this.flashes.delete(id)
    for (let i = this.fractures.length - 1; i >= 0; i--) {
      const piece = this.fractures[i]!
      const u = (time - piece.time) / 0.42
      if (u >= 1) this.fractures.splice(i, 1)
      else fracture(b, piece, u)
    }
    if (frame.thread) silk(b, frame.thread, time)
    if (frame.phase === 'down') {
      const p = frame.actors.find((a) => a.kind === 'tailor')
      if (p) {
        this.sites ??= spillSites(frame, p.pos)
        spill(b, p.pos, this.sites, frame.phaseTime)
      }
    }
    if (this.dash) {
      const { a, b: end, time: start } = this.dash
      const len = distance(a, end)
      const age = time - start
      if (age > 0.32) this.dash = null
      else {
        b.push(a.x, 0, a.z, bearing(a, end))
        for (let i = 0; i < 5; i++) {
          const z = i * 0.2 * len
          const u = (age - z * 0.03) / 0.2
          if (u < 0 || u >= 1) continue
          const hue = u < 0.38 ? c.cobalt : c.cyan
          b.push(0, 0.73, z, 0, 0.56, 0, 1 - u * 0.78)
          b.put('skirt', hue, 0, 0, 0, 0.96, 1.32, 1.08, 0, 0, 0, 'aura')
          b.put('stone', hue, 0, 0.76, 0, 0.94, 0.91, 1.18, 0, 0, 0, 'ghost')
          b.halo(c.cyan, 0, 0.94, 0, 1.38)
          for (const s of [-1, 1]) {
            b.put('gem', c.cyan, s * (0.32 + u * 0.63), 0.17, -0.46, 0.113, 0.16, 1.72, 0, -0.44, 0, 'ghost')
          }
          b.pop()
        }
        b.pop()
      }
    }
    for (let i = this.cuts.length - 1; i >= 0; i--) {
      const cut = this.cuts[i]!
      const u = (time - cut.time) / 0.23
      if (u >= 1) this.cuts.splice(i, 1)
      else snap(b, cut.a, cut.b, u)
    }
    for (const p of this.pool) {
      const t = time - p.birth
      if (t >= p.life || t < 0) continue
      const scale = 1 - t / p.life
      const d = p.speed * t * (0.5 + 0.5 * scale)
      const y = 0.52 + t * (p.lift - 16 * t)
      const x = p.x + d * Math.sin(p.dir),
        z = p.z + d * Math.cos(p.dir)
      if (p.shard) {
        b.put(
          'box',
          scale < 0.6 ? c.black : p.color,
          x,
          Math.max(0.08, y),
          z,
          0.32 * scale,
          0.45 * scale,
          0.3 * scale,
          p.dir,
          t * 14,
          p.dir + t * 10,
        )
      } else {
        b.put(
          'gem',
          p.color,
          x,
          Math.max(0.08, y),
          z,
          0.12 * scale,
          0.11 * scale,
          0.61 * scale,
          p.dir,
          -p.lift * 0.16,
          0,
          'solid',
        )
      }
    }
  }
}
