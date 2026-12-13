import type { Frame } from '../shared'
import './overlay.css'

export function createOverlay(root: HTMLElement) {
  root.innerHTML = `
    <div class="loft-title">
      <h1>Cloudhem</h1>
      <div class="loft-prompt">Press <kbd>Enter</kbd> to begin</div>
    </div>
    <div class="loft-landing" hidden>
      <span><kbd>WASD</kbd> / <kbd>↑←↓→</kbd> Move</span>
      <span><kbd>J</kbd> Sew</span>
      <span><kbd>K</kbd> Dash</span>
      <span><kbd>L</kbd> Snap</span>
      <span><kbd>M</kbd> Mute</span>
    </div>
    <div class="loft-return" role="status"></div>
  `
  const title = root.querySelector<HTMLElement>('.loft-title')!
  const landing = root.querySelector<HTMLElement>('.loft-landing')!
  const prompt = root.querySelector<HTMLElement>('.loft-return')!
  const hints = landing.querySelectorAll('span')
  const keys = [
    ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'],
    ['KeyJ'], ['KeyK'], ['KeyL'], ['KeyM'],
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
    landing.hidden = frame.phase !== 'quiet'
    landing.classList.remove('loft-used')
    for (const hint of hints) hint.classList.remove('loft-used')
    if (!landing.hidden) window.addEventListener('keydown', onHint, { passive: true })
  }

  function update(frame: Frame) {
    if (frame.phase !== 'quiet' && !landing.hidden && !landing.classList.contains('loft-used')) {
      dispose()
      landing.classList.add('loft-used')
    }
    if (frame.canRestart && !prompt.hasChildNodes()) {
      prompt.innerHTML = `<span class="loft-prompt"><kbd>Enter</kbd> to ${frame.phase === 'down' ? 'retry' : 'replay'}</span>`
    }
  }

  return { reset, update, dispose }
}
