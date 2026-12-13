import { BoxGeometry, Group, InstancedMesh, Matrix4, Mesh } from 'three'
import {
  LANDING, PRACTICE_KNOT, ROOF, TAILOR_HP, WHEEL, makeActor,
  type Frame, type RoomGroup, type WorldModule, type WorldOptions,
} from '../shared'

export function createWorld({ material, overlay }: WorldOptions): WorldModule {
  let serial = 0
  const nextId = () => ++serial
  const wheel = new Group()
  wheel.position.set(WHEEL.at.x, 0, WHEEL.at.z)
  const room: RoomGroup = Object.assign(new Group(), { wheel, cups: [], gutters: [] })
  const roof = new Mesh(new BoxGeometry(ROOF.width, 1, ROOF.depth), material('iron'))
  roof.position.y = -0.51
  const tiles = new InstancedMesh(new BoxGeometry(1.97, 0.01, 1.95), material('tile'), 13 * 9)
  const matrix = new Matrix4()
  let index = 0
  for (let z = -8; z <= 8; z += 2) {
    for (let x = -12; x <= 12; x += 2) {
      tiles.setMatrixAt(index++, matrix.makeTranslation(x, -0.005, z))
    }
  }
  room.add(roof, tiles, wheel)

  function landing(started: boolean, retry = false): Frame {
    return {
      tick: 0, started, canRestart: false, phaseTime: 0,
      phase: retry ? 'fight' : 'quiet', wave: retry ? 1 : 0,
      actors: [makeActor(nextId(), 'tailor', LANDING, { x: 0, z: -1 }, 0.4, TAILOR_HP)],
      shots: [], thread: null,
      knot: retry ? null : { id: nextId(), kind: 'practice', at: PRACTICE_KNOT },
      shutters: [], cup: { at: { x: -10, z: 0 }, used: false },
    }
  }

  let frame = landing(false)
  overlay.innerHTML = `
    <h1 style="margin: 1.5vh 0 0">Cloudhem</h1>
    <div style="position: absolute; bottom: 2vh; width: 100%">Press Enter to start</div>
  `

  return {
    room, nextId,
    arena: {
      sweep: (from, delta) => ({ x: from.x + delta.x, z: from.z + delta.z }),
      clear: () => true,
    },
    get frame() { return frame },
    reset(mode) {
      frame = landing(true, mode === 'retry')
      overlay.replaceChildren()
    },
    advance({ actors, shots, thread }, dt) {
      frame = { ...frame, actors, shots, thread, tick: frame.tick + 1, phaseTime: frame.phaseTime + dt }
      return []
    },
    dispose() {
      tiles.dispose()
      tiles.geometry.dispose()
      roof.geometry.dispose()
      overlay.replaceChildren()
    },
  }
}
