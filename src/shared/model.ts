// World metres on XZ (+X east, -Z north). Times are seconds unless named ticks.
export type V = Readonly<{ x: number; z: number }>
export type EnemyKind = 'tack' | 'reel' | 'press'
export type Kind = 'tailor' | EnemyKind
export type Phase = 'quiet' | 'fight' | 'release' | 'rain' | 'down'
export type StartMode = 'start' | 'retry' | 'replay'
export type Pose =
  | 'idle' | 'move' | 'swing' | 'thrust' | 'dash' | 'snap'
  | 'windup' | 'charge' | 'fire' | 'stamp' | 'recover' | 'stun' | 'fall'

export type Shape =
  | Readonly<{ type: 'line'; a: V; b: V; width: number }> // full width
  | Readonly<{ type: 'disc'; at: V; radius: number }>
  | Readonly<{ type: 'fan'; at: V; ends: readonly [V, V, V] }> // clipped bead paths

export interface Tell {
  readonly shape: Shape
  readonly duration: number
  readonly remaining: number
}

export interface Intent {
  readonly id: number
  readonly velocity: V // m/s, including Tack travel
  readonly facing: V // unit vector
  readonly pose: Pose
  // Carry the tell through launch. Pulse fire for one tick. Combat resolves
  // that same shape (Tack lane, Press disc or three Reel bead rays).
  readonly attack?: Tell & { readonly fire: boolean }
}

export interface Actor {
  readonly id: number
  readonly kind: Kind
  readonly pos: V
  readonly facing: V
  readonly radius: number
  readonly hp: number
  readonly maxHp: number
  readonly pose: Pose
  readonly poseTime: number // elapsed, reset on pose change or new swing
  readonly combo: 0 | 1 | 2 | 3
  readonly tell: Tell | null
  // Combat counts these down to zero. Enemies owns private attack timers.
  readonly stun: number
  readonly guardBreak: number
  readonly invulnerable: number
  readonly dashCooldown: number
}

export interface Shot {
  readonly id: number
  readonly owner: number
  readonly pos: V
  readonly velocity: V
  readonly radius: number
  readonly remaining: number
}

export interface Thread {
  readonly a: V
  readonly b: V
  readonly remaining: number
}

export interface Knot {
  readonly id: number
  readonly kind: 'practice' | 'final'
  readonly at: V
}

export interface Shutter {
  readonly side: 'west' | 'east' | 'north'
  readonly at: V // spawn centre
  readonly incoming: EnemyKind | null
  readonly remaining: number // may hold at zero while occupied
}

export interface Frame {
  readonly tick: number // per run, excludes hit stop
  readonly started: boolean
  readonly canRestart: boolean // after button spill or first bloom
  readonly phase: Phase
  readonly phaseTime: number
  readonly wave: 0 | 1 | 2 | 3
  readonly actors: readonly Actor[] // one tailor (retained on defeat) and living foes
  readonly shots: readonly Shot[]
  readonly thread: Thread | null
  readonly knot: Knot | null // active, reachable knots only
  readonly shutters: readonly Shutter[]
  readonly cup: Readonly<{ at: V; used: boolean }>
}

// Events are edges. Include positions/kinds needed even after a victim is removed.
export type GameEvent =
  | Readonly<{ type: 'dash' | 'snap'; a: V; b: V; hits: readonly number[] }>
  | Readonly<{ type: 'hit' | 'block' | 'break' | 'fall' | 'spawn' | 'cancel'; id: number; at: V; kind: Kind }>
  | Readonly<{ type: 'swing'; id: number; at: V; combo: 1 | 2 | 3 }>
  | Readonly<{ type: 'windup' | 'fire'; id: number; at: V; kind: EnemyKind; shape: Shape }>
  | Readonly<{ type: 'knot' | 'heal' | 'cut'; id: number; at: V }>
  | Readonly<{ type: 'shutter'; side: Shutter['side']; at: V; kind: EnemyKind }>
  | Readonly<{ type: 'phase'; phase: Phase }>
  | Readonly<{ type: 'reset'; mode: StartMode }>

export interface Arena {
  /** Clip a disc against scenery and perimeter. Return the end position. */
  sweep(from: V, delta: V, radius: number): V
  /** Stop at first contact without sliding. */
  cast(from: V, delta: V, radius: number): V
  /** True for a segment unobstructed by scenery. Ignores actors. */
  clear(a: V, b: V): boolean
}
