import { LANDING, type Frame } from '../shared'
import { wordmark } from './wordmark'
import './overlay.css'

function button(label: string) {
  return `<button type="button" class="loft-prompt"><strong>${label}</strong> <kbd>Enter</kbd> or <kbd>Space</kbd></button>`
}

export function createOverlay(root: HTMLElement) {
  root.innerHTML = `
    <div class="loft-title">
      <h1 aria-label="Cloudhem">${wordmark}</h1>
      <p>The rain has been sewn shut.</p>
      ${button('Begin')}
    </div>
    <div class="loft-lesson" hidden><kbd>K</kbd> Dash through the knot <b>→</b> <kbd>L</kbd> Snap</div>
    <div class="loft-landing" hidden>
      <span><kbd>WASD</kbd> <kbd>←↑↓→</kbd> Move</span>
      <span><kbd>J</kbd> Sew</span>
      <span><kbd>K</kbd> Dash</span>
      <span><kbd>L</kbd> Snap</span>
      <span><kbd>M</kbd> Mute</span>
    </div>
    <div class="loft-return" role="status"></div>
  `
  const title = root.querySelector<HTMLElement>('.loft-title')!
  const lesson = root.querySelector<HTMLElement>('.loft-lesson')!
  const landing = root.querySelector<HTMLElement>('.loft-landing')!
  const prompt = root.querySelector<HTMLElement>('.loft-return')!
  const hints = landing.querySelectorAll('span')
  const keys = [
    ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'],
    ['KeyJ', 'KeyZ'], ['KeyK', 'KeyX', 'Space'], ['KeyL', 'KeyC'], ['KeyM'],
  ]

  // Only observe first presses to fade the hints. Main owns forwarding and mute.
  function onHint(event: KeyboardEvent) {
    if (event.repeat || event.metaKey || event.altKey || event.ctrlKey) return
    const index = keys.findIndex(codes => codes.includes(event.code))
    hints[index]?.classList.add('loft-used')
  }

  function dispose() {
    window.removeEventListener('keydown', onHint)
  }

  function reset(frame: Frame) {
    dispose()
    title.hidden = true
    prompt.replaceChildren()
    lesson.classList.remove('loft-final')
    lesson.hidden = frame.phase !== 'quiet'
    landing.hidden = frame.phase !== 'quiet'
    landing.classList.remove('loft-used')
    for (const hint of hints) hint.classList.remove('loft-used')
    if (!landing.hidden) window.addEventListener('keydown', onHint, { passive: true })
  }

  function update(frame: Frame) {
    const player = frame.actors[0]!
    const onLanding = Math.hypot(player.pos.x - LANDING.x, player.pos.z - LANDING.z) < 3
    const teach = !!frame.knot && (frame.phase === 'release' || onLanding || !!frame.thread)
    if (lesson.hidden === teach) {
      lesson.classList.toggle('loft-final', frame.phase === 'release')
      lesson.hidden = !teach
    }
    if (frame.phase !== 'quiet' && !landing.hidden && !landing.classList.contains('loft-used')) {
      dispose()
      landing.classList.add('loft-used')
    }
    if (frame.canRestart && !prompt.hasChildNodes()) {
      landing.hidden = true
      prompt.innerHTML = button(frame.phase === 'down' ? 'Retry' : 'Replay')
    }
  }

  return { reset, update, dispose }
}
