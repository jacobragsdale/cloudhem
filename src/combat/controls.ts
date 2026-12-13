import type { V } from '../shared'
import { countdown, unit } from './geometry'

type Action = 'sew' | 'dash' | 'snap'
const bindings: Partial<Record<string, Action>> = {
  KeyJ: 'sew', KeyZ: 'sew',
  KeyK: 'dash', KeyX: 'dash', Space: 'dash',
  KeyL: 'snap', KeyC: 'snap',
}

export class Controls {
  private held = new Set<string>()
  private pending = new Map<Action, { direction: V | null; remaining: number }>()

  key(code: string, down: boolean) {
    if (!down) {
      this.held.delete(code)
      return
    }
    if (this.held.has(code)) return
    this.held.add(code)
    const action = bindings[code]
    if (action) this.pending.set(action, { direction: this.direction(), remaining: 0.1 })
  }

  direction(): V | null {
    const pressed = (key: string, arrow: string) => Number(this.held.has(key) || this.held.has(arrow))
    const x = pressed('KeyD', 'ArrowRight') - pressed('KeyA', 'ArrowLeft')
    const z = pressed('KeyS', 'ArrowDown') - pressed('KeyW', 'ArrowUp')
    return x || z ? unit({ x, z }) : null
  }

  has(action: Action) {
    return this.pending.has(action)
  }

  take(action: Action) {
    const press = this.pending.get(action)
    this.pending.delete(action)
    return press
  }

  // Only simulation steps age presses. A snap made in flight belongs to landing.
  advance(dt: number, dashing: boolean) {
    for (const [action, press] of this.pending) {
      if (dashing && action === 'snap') continue
      press.remaining = countdown(press.remaining, dt)
      if (!press.remaining) this.pending.delete(action)
    }
  }

  clear() {
    this.held.clear()
    this.pending.clear()
  }
}
