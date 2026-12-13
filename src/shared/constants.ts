import type { Actor, Kind, V } from './model'

export const HZ = 60
export const DT = 1 / HZ
export const MAX_PIXEL_RATIO = 1.5
export const CAMERA_PITCH = 52 // degrees below horizontal
export const TAILOR_HP = 5
export const DASH_COOLDOWN = 0.65
export const THREAD_LIFETIME = 1.5
export const BEAD_RADIUS = 0.16
export const SHUTTER_WARNING = 0.8

export const ROOF = { width: 26, depth: 18 } as const
export const LANDING = { x: 0, z: 7 } as const
export const PRACTICE_KNOT = { x: 0, z: 5 } as const
export const KNOT_LOWER_TIME = 0.48
export const FINAL_KNOT = { x: 0, z: -5 } as const
export const LOOM = { x: 0, z: -8 } as const
export const BED = { at: { x: -6, z: 0 }, width: 3, depth: 6 } as const
export const WHEEL = { at: { x: 6, z: -1 }, radius: 1.7 } as const

export function makeActor(id: number, kind: Kind, pos: V, facing: V, radius: number, hp: number): Actor {
  return {
    id, kind, pos, facing, radius, hp, maxHp: hp,
    pose: 'idle', poseTime: 0, combo: 0, tell: null,
    stun: 0, guardBreak: 0, invulnerable: 0, dashCooldown: 0,
  }
}

export const PALETTE = {
  aubergine: '#251E38',
  slate: '#484467',
  firedRose: '#B66C60',
  chalk: '#FFEAC3',
  saffron: '#FFB521',
  paleGold: '#FFF585',
  vermilion: '#FF493E',
  verdigris: '#54CDB5',
} as const

// Semantic material IDs. Art may shade each surface independently.
export const SURFACES = {
  tile: 'firedRose', clay: 'firedRose', rim: 'chalk', grout: 'aubergine',
  wood: 'firedRose', soil: 'aubergine', leaf: 'verdigris', root: 'firedRose',
  brass: 'saffron', copper: 'firedRose', iron: 'slate', ink: 'aubergine',
  gutter: 'slate', water: 'verdigris', cloud: 'chalk', storm: 'slate',
  porcelain: 'chalk', flower: 'chalk', coat: 'saffron', thread: 'paleGold',
  danger: 'vermilion', shadow: 'aubergine',
} as const satisfies Record<string, keyof typeof PALETTE>

export type Surface = keyof typeof SURFACES
