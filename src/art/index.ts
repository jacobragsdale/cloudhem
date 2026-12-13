import { OrthographicCamera, Scene, WebGLRenderer } from 'three'
import { DT, MAX_PIXEL_RATIO, ROOF, type ArtModule, type Frame, type RoomGroup } from '../shared'
import { Blocks, distance, heading, mix, pitch } from './blocks'
import { Effects } from './effects'
import { Loft } from './loft'
import { machine } from './machines'
import { ink, Press } from './print'
import { Rain } from './rain'
import { Scarf, tailor } from './tailor'
import { Tells } from './tells'

function actors(
  blocks: Blocks,
  effects: Effects,
  frame: Frame,
  before: Frame | null,
  alpha: number,
  time: number,
  scarf: Scarf,
  dt: number,
  heal: number,
  spins: Map<number, number>,
) {
  for (const a of frame.actors) {
    const prev = before?.actors.find((p) => p.id === a.id) ?? a
    const x = mix(prev.pos.x, a.pos.x, alpha)
    const z = mix(prev.pos.z, a.pos.z, alpha)
    const age = a.pose === prev.pose && a.poseTime >= prev.poseTime ? mix(prev.poseTime, a.poseTime, alpha) : a.poseTime
    const delta = heading(a.facing) - heading(prev.facing)
    const yaw =
      a.pose === prev.pose
        ? heading(prev.facing) + Math.atan2(Math.sin(delta), Math.cos(delta)) * alpha
        : heading(a.facing)
    const hit = effects.flash(a.id, time)
    blocks.push(x, 0, z)
    const size = a.radius * 2 + 0.55
    blocks.put('disc', ink.black, 0.28, 0.056, 0.11, size * 1.31, 1, size * 0.86, -0.34, 0, 0, 'shadow')
    blocks.put('disc', ink.black, 0, 0.058, 0, size * 0.85, 1, size * 0.67, 0, 0, 0, 'shadow')
    if (a.kind === 'tailor')
      tailor(blocks, a, yaw, frame.phase === 'down' ? frame.phaseTime : age, time, hit, scarf, dt, heal)
    else {
      const spin = a.kind === 'reel' ? (spins.get(a.id) ?? 0) - ((1 - alpha) * distance(prev.pos, a.pos)) / 0.9 : 0
      machine(blocks, a, yaw, age, hit, spin, time)
    }
    blocks.pop()
  }

  for (const shot of frame.shots) {
    const prev = before?.shots.find((p) => p.id === shot.id) ?? shot
    const d = shot.radius * 2
    blocks.push(mix(prev.pos.x, shot.pos.x, alpha), 0.4, mix(prev.pos.z, shot.pos.z, alpha), heading(shot.velocity))
    blocks.put('disc', ink.black, 0, -0.35, 0, d, 1, d, 0, 0, 0, 'shadow')
    blocks.halo(ink.magenta, 0, 0.18, 0, 1.25)
    blocks.put('gem', ink.vermilion, 0, 0, -0.32, d * 0.87, d * 0.87, 0.97, 0, 0, 0, 'ghost')
    blocks.put('stone', ink.black, 0, 0, 0, d + 0.17, d + 0.17, d + 0.17)
    blocks.put('stone', ink.magenta, 0, 0.11, 0, d + 0.045, d + 0.045, d + 0.045, 0, 0, 0, 'solid')
    blocks.put('stone', ink.white, 0, 0.24, 0, d * 0.43, d * 0.43, d * 0.43, 0, 0, 0, 'solid')
    blocks.pop()
  }
}

export function createArt(canvas: HTMLCanvasElement): ArtModule {
  const renderer = new WebGLRenderer({ canvas, antialias: true })
  const scene = new Scene()
  const camera = new OrthographicCamera(-1, 1, 1, -1, 0.1, 120)
  camera.rotation.x = -pitch
  const press = new Press()
  const blocks = new Blocks(press)
  const tells = new Tells()
  const effects = new Effects()
  const loft = new Loft()
  const scarf = new Scarf()
  let healed = -1
  const spins = new Map<number, number>()
  scene.add(press.sky, blocks.root, tells.root)
  let rain: Rain | undefined
  let room: RoomGroup | undefined
  let current: Frame | null = null
  let time = 0,
    last = 0
  let width = 0,
    height = 0,
    ratio = 0

  function resize() {
    const { clientWidth: w, clientHeight: h } = canvas
    const pixelRatio = Math.min(devicePixelRatio, MAX_PIXEL_RATIO)
    if (!w || !h || (w === width && h === height && ratio === pixelRatio)) return
    width = w
    height = h
    ratio = pixelRatio
    renderer.setDrawingBufferSize(w, h, pixelRatio)
    // Leave headroom for the raised loom and a cutaway under the front lip.
    const half = Math.max(ROOF.depth * Math.sin(pitch) + 5.45, ((ROOF.width + 3.3) * h) / w) / 2
    camera.top = half
    camera.bottom = -half
    camera.right = (half * w) / h
    camera.left = -camera.right
    press.view.value.set(2 * camera.right, 2 * camera.top)
    camera.updateProjectionMatrix()
  }

  function reset() {
    effects.reset()
    tells.reset()
    loft.reset()
    spins.clear()
    scarf.reset()
    healed = -1
    time = 0
    current = null
  }

  return {
    material: press.material,
    render(nextRoom, frame, events, alpha, prior) {
      if (room !== nextRoom) {
        room?.removeFromParent()
        rain?.dispose()
        room = nextRoom
        rain = new Rain(room)
        scene.add(room, rain.flowers)
        reset()
      }
      resize()
      if (events.some((e) => e.type === 'reset') || (current && frame.tick < current.tick)) reset()
      if (frame.tick !== current?.tick) {
        const before = current
        current = frame
        // Roll by arc length travelled. Keep the angle through stops and windups.
        for (const id of spins.keys()) if (!frame.actors.some((a) => a.id === id)) spins.delete(id)
        for (const a of frame.actors) {
          if (a.kind !== 'reel') continue
          const prev = before?.actors.find((p) => p.id === a.id)
          if (prev) spins.set(a.id, (spins.get(a.id) ?? 0) + distance(prev.pos, a.pos) / 0.9)
        }
      }
      // Interpolate from the last simulation tick even on multi-tick draws.
      // Main pins alpha at one throughout hit stop.
      const now = performance.now() * 0.001
      const dt = frame.started ? Math.max(0, (frame.tick + alpha) * DT - time) : Math.min(0.06, now - last)
      last = now
      time += dt
      const rainTime = frame.phase === 'rain' ? frame.phaseTime : 0
      press.rain.value = rainTime
      press.spring.value.set(frame.cup.at.x, frame.cup.at.z)
      press.time.value = time
      const player = frame.actors.find((a) => a.kind === 'tailor')
      effects.consume(events, time, player ? heading(player.facing) : 0)
      if (events.some((e) => e.type === 'heal')) healed = time
      const kick = effects.recoil(time)
      camera.position.set(kick.x, 40 * Math.sin(pitch) + 0.7, 40 * Math.cos(pitch) + kick.z)

      blocks.begin()
      loft.draw(blocks, room, frame, time, dt)
      rain?.draw(blocks, room, rainTime, frame.cup.at)
      tells.draw(frame, events, time)
      actors(blocks, effects, frame, prior, alpha, time, scarf, dt, Math.max(0, 1 - (time - healed) * 2.6), spins)
      effects.draw(blocks, frame, time)
      blocks.end()
      renderer.render(scene, camera)
    },
    dispose() {
      reset()
      scene.clear()
      rain?.dispose()
      tells.dispose()
      blocks.dispose()
      press.dispose()
      renderer.dispose()
    },
  }
}
