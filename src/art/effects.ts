import { TAILOR_HP, THREAD_LIFETIME, type Frame, type GameEvent, type Thread, type V } from '../shared'
import { Blocks, bearing, clamp, distance, ease, mix, noise, tau } from './blocks'
import { ink as c } from './print'

function silk(b: Blocks, thread: Thread, time: number) {
  const { a, b: end, remaining } = thread
  const taut = clamp(1 - remaining / THREAD_LIFETIME)
  const length = distance(a, end)
  b.push(a.x, 0.25, a.z, bearing(a, end))
  const width = 0.092 - 0.041 * taut
  const bend = 0.12 * (1 - ease(taut * 1.65)) * Math.sin(time * 13)
  for (let i = 0; i < 12; i++) {
    const z = (i * length) / 12,
      next = ((i + 1) * length) / 12
    const x = Math.sin((i * Math.PI) / 12) * bend,
      x2 = Math.sin(((i + 1) * Math.PI) / 12) * bend
    b.line(c.rust, x, z, x2, next, 0, width + 0.061)
    b.line(c.paleGold, x, z, x2, next, 0.012, width)
    b.line(c.saffron, x, z, x2, next, 0.026, width * 3, 'aura')
    // A fine highlight keeps the cut readable through a cluster of machines.
    b.line(c.paleGold, x, z, x2, next, 0.013, width * 0.56, 'flare')
  }
  for (const z of [0, length]) {
    b.halo(c.saffron, 0, 0.08, z, 1.03)
    b.put('gem', c.white, 0, 0.03, z, 0.24, 0.27, 0.26, 0, 0, 0, 'solid')
    b.put('ring', c.saffron, 0, 0.022, z, 0.42, 1, 0.42)
  }
  const glint = (time * 1.9) % 1
  b.halo(c.paleGold, Math.sin(glint * Math.PI) * bend, 0.055, glint * length, 0.96)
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

function spill(b: Blocks, at: V, age: number) {
  for (let i = 0; i < TAILOR_HP; i++) {
    const a = (i * tau) / TAILOR_HP + 0.16
    const d = (0.94 + 0.71 * noise(i)) * clamp(age * 2.1) ** 0.64
    const hop = Math.abs(Math.sin((age + 0.09) * 12)) * (1 - clamp(age / 0.68))
    b.push(at.x + Math.cos(a) * d, 0.105 + hop, at.z + Math.sin(a) * d, a, hop * 7)
    b.put('drum', c.black, 0, 0, 0, 0.29, 0.06, 0.29)
    b.put('drum', c.white, 0, 0.015, 0, 0.235, 0.08, 0.235, 0, 0, 0, 'solid')
    for (const s of [-1, 1]) b.put('drum', c.black, s * 0.042, 0.06, 0, 0.04, 0.01, 0.04)
    b.pop()
  }
}

function snap(b: Blocks, a: V, end: V, u: number) {
  const len = distance(a, end)
  const size = (1 - u) ** 2
  b.push(a.x, 0.44, a.z, bearing(a, end))
  b.halo(c.paleGold, 0, 0.35, len / 2, 3.5 * size)
  b.put('gem', c.paleGold, 0, 0, len / 2, 0.92 * size, 0.52 * size, len + 1, 0, 0, 0, 'ghost')
  b.put('gem', c.white, 0, 0.012, len / 2, 0.37 * size, 0.19 * size, len + 1.6, 0, 0, 0, 'flare')
  for (const s of [-1, 1]) {
    b.line(c.paleGold, 0, 0, s * u * 0.48, len * 0.48, 0.21, 0.067 * size)
    b.line(c.white, s * u * 0.48, len * 0.48, 0, len, 0.21, 0.067 * size)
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
  private flashes = new Map<number, number>()
  private cuts: { a: V; b: V; time: number }[] = []
  private kick = { strength: 0, start: 0, angle: 0 }
  private dash: { a: V; b: V; time: number } | null = null

  reset() {
    this.cursor = 0
    this.flashes.clear()
    this.cuts.length = 0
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
      p.color = i % 3 ? color : shard ? c.peach : c.white
    }
  }

  consume(events: readonly GameEvent[], time: number, playerYaw: number) {
    const kick = (strength: number, angle: number) => {
      if (time > this.kick.start || strength > this.kick.strength) this.kick = { strength, start: time, angle }
    }
    for (const e of events) {
      switch (e.type) {
        case 'dash':
          this.dash = { a: e.a, b: e.b, time }
          this.burst(e.a, time, c.paleGold, 9)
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
            this.burst(e.at, time, c.rust, 22, true)
          } else this.burst(e.at, time, c.vermilion, 7)
          break
        case 'cut':
          this.burst(e.at, time, c.vermilion, 11)
          break
        case 'heal':
          this.burst(e.at, time, c.verdigris, 24)
          break
        case 'spawn':
          this.burst(e.at, time, c.peach, 10)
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
    if (frame.thread) silk(b, frame.thread, time)
    if (frame.phase === 'down') {
      const p = frame.actors.find((a) => a.kind === 'tailor')
      if (p) spill(b, p.pos, frame.phaseTime)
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
          const u = (age - z * 0.03) / 0.18
          if (u < 0 || u >= 1) continue
          b.push(0, 0.72, z, 0, 0.54, 0, 1 - u * 0.8)
          b.put('skirt', c.saffron, 0, 0, 0, 1.21, 0.91, 1.2, 0, 0, 0, 'aura')
          b.put('drum', c.white, 0, 0.55, 0, 1.26, 0.18, 1.25, 0, 0, 0, 'aura')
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
        b.put('box', p.color, x, Math.max(0.08, y), z, 0.32 * scale, 0.45 * scale, 0.3 * scale, p.dir, t * 14, p.dir + t * 10)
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
