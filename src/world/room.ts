import { Group } from 'three'
import { LOOM, PRACTICE_KNOT, WHEEL, type Frame, type RoomGroup, type WorldOptions } from '../shared'
import { loom, undercroft } from './architecture'
import { builder, primitives } from './builder'
import { wetCup } from './layout'
import { channels, nursery, spool } from './nursery'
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

  const wheel = component('Spool')
  const belly = component('Rain seam')
  const clasp = component('Fastening')
  const treadle = component('Treadle')
  const water = component('Wet cup')
  roof(base)
  undercroft(base)
  loom(base, belly.parts)
  clasp.parts.part('peg', 'brass', LOOM.x, 1.68, LOOM.z + 0.13, 0.24, 0.34, 0.24)
  clasp.parts.part('peg', 'ink', LOOM.x, 1.87, LOOM.z + 0.13, 0.101, 0.04, 0.101)
  const cups = nursery(base)
  const gutters = channels(base)
  spool(base, wheel.parts)
  wheel.group.position.set(WHEEL.at.x, 0, WHEEL.at.z)

  const { x, z } = PRACTICE_KNOT
  base.disc('iron', x, 0.012, z, 0.78, 0.024)
  base.ring('brass', x, 0.027, z, 0.735)
  treadle.parts.disc('copper', x, 0.026, z, 0.62, 0.05)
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
