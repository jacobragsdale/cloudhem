// Reserve room for warnings and the thread even in a pile of simultaneous impacts.
const limits = { music: 22, air: 18, effect: 24, warning: 10, accent: 12 }
type Bus = keyof typeof limits
export const PULSE = 60 / 96
export const EIGHTH = PULSE / 3

interface Note {
  at: number
  hz: number
  gain: number
  length: number
  bus?: Bus
  pan?: number
  wave?: OscillatorType | 'noise'
  to?: number
  slide?: number
  attack?: number
  hold?: number
  swell?: boolean
  q?: number
  echo?: boolean
  owner?: number
}

interface Voice {
  at: number
  bus: Bus
  owner: number | undefined
  source: AudioScheduledSourceNode
  envelope: AudioParam
  nodes: AudioNode[]
}

function ramp(param: AudioParam, value: number, now: number, seconds: number) {
  // Only used on target curves, so changing direction preserves the current level.
  param.cancelScheduledValues(now)
  param.setTargetAtTime(value, now, seconds / 5)
}

export class Synth {
  private readonly noise: AudioBuffer
  private readonly voices = new Set<Voice>()
  private readonly count = { music: 0, air: 0, effect: 0, warning: 0, accent: 0 }
  private readonly bed: GainNode
  private readonly mix: DynamicsCompressorNode
  private readonly master: GainNode
  private readonly echo: BiquadFilterNode
  private readonly taps: AudioNode[] = []

  constructor(readonly ctx: AudioContext) {
    this.master = ctx.createGain()
    this.master.gain.value = 0
    this.mix = ctx.createDynamicsCompressor()
    this.mix.threshold.value = -12
    this.mix.knee.value = 9
    this.mix.ratio.value = 12
    this.mix.attack.value = 0.002
    this.mix.release.value = 0.16
    this.mix.connect(this.master).connect(ctx.destination)

    this.bed = ctx.createGain()
    this.bed.connect(this.mix)
    this.echo = ctx.createBiquadFilter()
    this.echo.frequency.value = 1650
    this.clearEcho()

    this.noise = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate)
    const data = this.noise.getChannelData(0)
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
  }

  // Two dark reflections across the roof. Rebuild on replay to flush the delay lines.
  private clearEcho() {
    this.echo.disconnect()
    for (const node of this.taps) node.disconnect()
    this.taps.length = 0
    for (const side of [-1, 1]) {
      const delay = this.ctx.createDelay()
      const gain = this.ctx.createGain()
      const pan = this.ctx.createStereoPanner()
      delay.delayTime.value = EIGHTH * (side < 0 ? 1.5 : 2.5)
      gain.gain.value = side < 0 ? 0.18 : 0.1
      pan.pan.value = side * 0.7
      this.echo.connect(delay).connect(gain).connect(pan).connect(this.bed)
      this.taps.push(delay, gain, pan)
    }
  }

  audible(on: boolean) {
    ramp(this.master.gain, on ? 0.82 : 0, this.ctx.currentTime, on ? 0.045 : 0.025)
  }

  duck(now: number) {
    ramp(this.bed.gain, 0.52, now, 0.025)
    this.bed.gain.setTargetAtTime(1, now + 0.11, 0.105)
  }

  play({
    at, hz, gain, length, bus = 'effect', wave = 'sine', pan = 0,
    to, slide = length, attack = 0.003, hold = 0, swell, q = 1, echo, owner,
  }: Note) {
    if (this.count[bus] >= limits[bus]) return
    const ctx = this.ctx
    const env = ctx.createGain()
    const stereo = ctx.createStereoPanner()
    stereo.pan.value = pan
    env.connect(stereo).connect(bus === 'music' || bus === 'air' ? this.bed : this.mix)
    if (echo) stereo.connect(this.echo)
    const nodes: AudioNode[] = [env, stereo]
    let source: AudioBufferSourceNode | OscillatorNode
    let frequency: AudioParam
    if (wave === 'noise') {
      source = ctx.createBufferSource()
      source.buffer = this.noise
      source.loop = true
      const filter = ctx.createBiquadFilter()
      filter.type = 'bandpass'
      filter.Q.value = q
      source.connect(filter).connect(env)
      nodes.push(filter)
      frequency = filter.frequency
    } else {
      source = ctx.createOscillator()
      source.type = wave
      source.connect(env)
      frequency = source.frequency
    }
    frequency.setValueAtTime(hz, at)
    if (to) frequency.exponentialRampToValueAtTime(to, at + slide)

    const end = at + length
    // A cancellation before the scheduled attack must hold silence, not unity.
    env.gain.value = 0
    env.gain.setValueAtTime(0, at)
    env.gain.linearRampToValueAtTime(gain, at + attack)
    env.gain.setValueAtTime(gain, at + attack + hold)
    if (swell) env.gain.linearRampToValueAtTime(0, end)
    else env.gain.exponentialRampToValueAtTime(0.00001, end)
    const voice = { at, bus, owner, source, envelope: env.gain, nodes }
    this.voices.add(voice)
    this.count[bus]++
    source.onended = () => this.remove(voice)
    if (wave === 'noise') source.start(at, Math.random() * this.noise.duration)
    else source.start(at)
    source.stop(end + 0.005)
  }

  private remove(voice: Voice) {
    if (!this.voices.delete(voice)) return
    this.count[voice.bus]--
    voice.source.onended = null
    voice.source.disconnect()
    for (const node of voice.nodes) node.disconnect()
  }

  // Also cancel sources scheduled ahead of the playhead, including an interrupted tell.
  stop(bus?: Bus, owner?: number) {
    const now = this.ctx.currentTime
    for (const voice of this.voices) {
      if (bus && voice.bus !== bus) continue
      if (owner !== undefined && owner !== voice.owner) continue
      if (voice.at >= now) {
        voice.source.stop(now)
        continue
      }
      const gain = voice.envelope
      if (gain.cancelAndHoldAtTime) gain.cancelAndHoldAtTime(now)
      else {
        const value = gain.value
        gain.cancelScheduledValues(now)
        gain.setValueAtTime(value, now)
      }
      gain.linearRampToValueAtTime(0, now + 0.014)
      voice.source.stop(now + 0.015)
    }
  }

  reset() {
    this.stop()
    this.clearEcho()
    ramp(this.bed.gain, 1, this.ctx.currentTime, 0.03)
  }

  dispose() {
    for (const voice of this.voices) {
      voice.source.stop()
      this.remove(voice)
    }
    for (const node of [...this.taps, this.echo, this.bed, this.mix, this.master]) node.disconnect()
  }
}
