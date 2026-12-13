import { Group } from 'three'
import { PRACTICE_KNOT, WHEEL, type Frame, type RoomGroup, type WorldOptions } from '../shared'
import { loom, undercroft } from './architecture'
import { builder, primitives } from './builder'
import { halfDepth, wetCup } from './layout'
import { astrolabe, channels, nursery } from './nursery'
import { roof } from './roof'

export function buildRoom(material: WorldOptions['material']) {
  const root = new Group()
  root.name = 'Catchloft'
  const shapes = primitives()
  const base = builder(root, material, shapes)
  const builders = [base]
  function component(name: string) {
    const group = new Group()
    group.name = name
    const parts = builder(group, material, shapes)
    root.add(group)
    builders.push(parts)
    return { group, parts }
  }

  const wheel = component('Astrolabe')
  const belly = component('Rain seam')
  const clasp = component('Fastening')
  const treadle = component('Treadle')
  const water = component('Wet cup')
  roof(base)
  undercroft(base)
  loom(base, belly.parts, clasp.parts)
  const cups = nursery(base)
  const gutters = channels(base)
  astrolabe(base, wheel.parts)
  wheel.group.position.set(WHEEL.at.x, 0, WHEEL.at.z)

  const { x, z } = PRACTICE_KNOT
  base.disc('iron', x, 0.009, z, 0.78, 0.018)
  base.ring('brass', x, 0.02, z, 0.735)
  base.disc('ink', x, 0.02, z, 0.65, 0.004)
  for (const side of [-1, 1]) {
    base.box('clay', side * 0.33, -0.21, halfDepth + 0.14, 0.26, 0.51, 0.68)
    base.box('brass', side * 0.33, 0.059, halfDepth + 0.18, 0.27, 0.043, 0.14)
  }
  base.box('gutter', 0, 0.014, halfDepth + 0.18, 0.4, 0.02, 0.51)
  for (let i = -1; i <= 1; i++) {
    base.box('iron', 0.13 * i, -0.24, halfDepth + 0.44, 0.056, 0.53, 0.068)
  }
  treadle.parts.disc('wood', x, 0.04, z, 0.62, 0.022)
  treadle.parts.ring('rim', x, 0.052, z, 0.56)
  water.parts.disc('water', wetCup.x, 0.46, wetCup.z, 0.293, 0.021)
  water.parts.ring('water', wetCup.x, 0.035, wetCup.z, 0.625)

  for (const b of builders) b.finish()
  const room: RoomGroup = Object.assign(root, { cups, gutters, wheel: wheel.group })

  function reset(frame: Frame) {
    wheel.group.rotation.set(0, 0, 0)
    update(frame)
  }
  function update(frame: Frame) {
    treadle.group.visible = frame.phase === 'quiet'
    belly.group.visible = frame.phase !== 'rain'
    clasp.group.visible = frame.phase !== 'release' && frame.phase !== 'rain'
    water.group.visible = !frame.cup.used
  }
  function dispose() {
    room.removeFromParent()
    for (const shape of Object.values(shapes)) shape.dispose()
    for (const b of builders) b.dispose()
  }
  return { room, reset, update, dispose }
}
