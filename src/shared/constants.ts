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
  // Midnight stone, cloud banks and weathered materials.
  obsidian: '#080B1B',
  aubergine: '#19152F',
  basalt: '#262F4B',
  slate: '#505C80',
  moonstone: '#8C9EC3',
  storm: '#302354',
  mist: '#665994',
  moss: '#246859',
  firedRose: '#A46158',
  bronze: '#C48949',

  // Cloth, light and gameplay cues.
  cobalt: '#3854BA',
  chalk: '#E6F6FF',
  saffron: '#FFAD32',
  paleGold: '#FFF180',
  cyan: '#44EAFF',
  verdigris: '#27F5B0',
  violet: '#A075FF',
  vermilion: '#FF3468',
  magenta: '#FF46B9',
} as const

// World requests these IDs. Art owns shading and emission for each one.
export const SURFACES = {
  tile: 'basalt', clay: 'slate', rim: 'moonstone', grout: 'obsidian',
  wood: 'basalt', soil: 'aubergine', leaf: 'moss', root: 'aubergine',
  brass: 'bronze', copper: 'firedRose', iron: 'slate', ink: 'obsidian',
  gutter: 'aubergine', water: 'cyan', cloud: 'mist', storm: 'storm',
  porcelain: 'violet', flower: 'verdigris', coat: 'cobalt', thread: 'paleGold',
  danger: 'vermilion', shadow: 'obsidian',
} as const satisfies Record<string, keyof typeof PALETTE>

export type Surface = keyof typeof SURFACES
