import './style.css'
import { createArt } from './art'
import { createAudio } from './audio'
import { createCombat } from './combat'
import { createEnemies } from './enemies'
import { createWorld } from './world'
import { DT, type GameEvent, type StartMode } from './shared'

const canvas = document.querySelector<HTMLCanvasElement>('#game')!
const overlay = document.querySelector<HTMLElement>('#overlay')!
const art = createArt(canvas)
const audio = createAudio()
const enemies = createEnemies()
const world = createWorld({
  overlay,
  material: surface => art.material(surface),
  spawn: (...args) => enemies.spawn(...args),
})
const combat = createCombat(() => world.nextId())

let muted = false
let paused = document.hidden
let hitStopTicks = 0
let events: GameEvent[] = []
let previous = performance.now()
let accumulator = 0
let frozen = false
let prior = world.frame

function resetClock() {
  previous = performance.now()
  accumulator = 0
}

function start(mode: StartMode) {
  audio.start()
  enemies.reset()
  combat.reset()
  world.reset(mode)
  prior = world.frame
  hitStopTicks = 0
  frozen = false
  events = [{ type: 'reset', mode }, { type: 'phase', phase: world.frame.phase }]
  resetClock()
}

function tick() {
  if (hitStopTicks > 0) {
    hitStopTicks--
    return
  }
  const { frame, arena } = world
  prior = frame
  const intents = enemies.think(frame, arena, DT)
  const result = combat.step(frame, intents, arena, DT)
  events.push(...result.events)
  events.push(...world.advance(result, DT))
  hitStopTicks = result.hitStopTicks
  frozen = hitStopTicks > 0
}

function draw(now: number) {
  if (!paused) {
    // Discard long stalls instead of running an unbounded catch-up loop.
    accumulator += Math.min(Math.max(0, now - previous) / 1000, 6 * DT)
    previous = now
    while (accumulator >= DT) {
      if (world.frame.started) tick()
      accumulator -= DT
    }
    const batch = events
    events = []
    const { room, frame } = world
    if (frame.started) audio.sync(frame, batch)
    art.render(room, frame, batch, frozen ? 1 : accumulator / DT, prior)
  }
  animation = requestAnimationFrame(draw)
}

function activate() {
  if (paused) return
  const { frame } = world
  if (!frame.started) start('start')
  else if (frame.canRestart) start(frame.phase === 'down' ? 'retry' : 'replay')
}

function onKey(event: KeyboardEvent) {
  const down = event.type === 'keydown'
  if (paused || (down && (event.altKey || event.metaKey || event.ctrlKey))) return
  const { code } = event
  const enter = code === 'Enter' || code === 'NumpadEnter'
  if (code.startsWith('Arrow') || enter || code === 'Space') event.preventDefault()
  if (event.repeat) return
  const { frame } = world
  // Space is a dash once playing. Consume its start edge before combat sees it.
  if (enter || (code === 'Space' && (!frame.started || frame.canRestart))) {
    if (down) activate()
  } else if (code === 'KeyM') {
    if (down) {
      muted = !muted
      audio.mute(muted)
    }
  } else if (frame.started) {
    combat.key(code, down)
  }
}

function pause(value: boolean) {
  if (paused === value) return
  paused = value
  combat.clearInput()
  resetClock()
  audio.pause(paused)
}

const listeners = new AbortController()
const options = { signal: listeners.signal }
canvas.addEventListener('click', activate, options)
overlay.addEventListener('click', activate, options)
window.addEventListener('keydown', onKey, options)
window.addEventListener('keyup', onKey, options)
window.addEventListener('blur', () => pause(true), options)
window.addEventListener('focus', () => pause(document.hidden), options)
document.addEventListener('visibilitychange', () => pause(document.hidden || !document.hasFocus()), options)

// Pull-only QA. Cloning on demand keeps live references private and costs nothing during play.
const snapshot = () => structuredClone({ frame: world.frame, paused, muted, hitStopTicks })
declare global {
  interface Window {
    readonly __CLOUDHEM__: { readonly snapshot: typeof snapshot }
  }
}
Object.defineProperty(window, '__CLOUDHEM__', { configurable: true, value: Object.freeze({ snapshot }) })

let animation = requestAnimationFrame(draw)
if (import.meta.hot) {
  import.meta.hot.dispose(() => {
    cancelAnimationFrame(animation)
    listeners.abort()
    world.dispose()
    art.dispose()
    audio.dispose()
  })
}
