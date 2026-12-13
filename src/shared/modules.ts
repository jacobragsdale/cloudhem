import type { Group, Material } from 'three'
import type { Surface } from './constants'
import type { Actor, Arena, EnemyKind, Frame, GameEvent, Intent, StartMode, V } from './model'

type Point3 = V & { readonly y: number }

// World builds static meshes once. Art rotates the wheel pivot, adds water
// along gutter paths and blooms at cup rims. All points are world-space.
export type RoomGroup = Group & {
  readonly wheel: Group
  readonly cups: readonly Point3[]
  readonly gutters: readonly (readonly Point3[])[]
}

export interface ArtModule {
  /** Shared, owned by Art. World disposes its geometry only. */
  material(surface: Surface): Material
  /** Called once per display frame. Fit the canvas, interpolate by ID and consume events once. */
  render(roomGroup: RoomGroup, frame: Frame, events: readonly GameEvent[], alpha: number, prior: Frame): void
  dispose(): void
}

export interface EnemiesModule {
  spawn(kind: EnemyKind, id: number, pos: V, facing: V): Actor
  /** One intent per living foe. Track decisions by ID, honor stun and cancel interrupted tells. */
  think(frame: Frame, arena: Arena, dt: number): readonly Intent[]
  reset(): void
}

export interface CombatResult {
  readonly actors: readonly Actor[] // retain tailor, remove dead foes after emitting fall
  readonly shots: Frame['shots']
  readonly thread: Frame['thread']
  readonly events: readonly GameEvent[]
  readonly hitStopTicks: number // max for the whole step, never summed
}

export interface CombatModule {
  /** Raw KeyboardEvent.code edges, including during hit stop. Sample and buffer internally. */
  key(code: string, down: boolean): void
  clearInput(): void
  reset(): void
  /** Move, resolve tailor first, then surviving attacks. Copy intent poses/tells
   * to actors, emit windup/fire/cancel edges and report knot hits by knot ID.
   * During down, leave combat inert so World can finish the defeat sequence. */
  step(frame: Frame, intents: readonly Intent[], arena: Arena, dt: number): CombatResult
}

export interface WorldOptions {
  readonly overlay: HTMLElement
  readonly material: ArtModule['material']
  readonly spawn: EnemiesModule['spawn']
}

export interface WorldModule {
  readonly room: RoomGroup
  readonly arena: Arena
  readonly frame: Frame // initially quiet, started=false
  nextId(): number // unique across actors, knots and shots, including replays
  /** Publish a fresh started frame at tick zero. Main emits reset and phase. */
  reset(mode: StartMode): void
  /** Adopt combat state, process knots, heals, spawns and phase changes, then
   * publish the next frame. Return only new World events, excluding Combat's. */
  advance(result: CombatResult, dt: number): readonly GameEvent[]
  dispose(): void
}

export interface AudioModule {
  /** Synchronous gesture entry. Handle audio availability/resume internally. */
  start(): void
  sync(frame: Frame, events: readonly GameEvent[]): void
  mute(on: boolean): void
  pause(paused: boolean): void
  dispose(): void
}
