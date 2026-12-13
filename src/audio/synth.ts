// Budget for two overlapping pads, the paired pluck and queued drums.
// Keep two simultaneous warnings and the thread clear of ordinary impacts.
const limits = { music: 28, air: 18, effect: 20, warning: 8, accent: 12 }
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
  panTo?: number
  wave?: OscillatorType | 'noise'
  cutoff?: [from: number, to: number, seconds: number]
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
    this.echo.frequency.value = 1850
    this.clearEcho()

    this.noise = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate)
    const data = this.noise.getChannelData(0)
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
  }

  // A close stone wall, then two softer returns from across the aqueduct.
  private clearEcho() {
    this.echo.disconnect()
    for (const node of this.taps) node.disconnect()
    this.taps.length = 0
    const floor = this.ctx.createBiquadFilter()
    floor.type = 'highpass'
    floor.frequency.value = 320
    this.echo.connect(floor)
    this.taps.push(floor)
    for (const [time, level, position] of [
      [0.061, 0.12, 0.45], [1.5 * EIGHTH, 0.23, -0.78], [2.5 * EIGHTH, 0.13, 0.85],
    ] as const) {
      const delay = this.ctx.createDelay()
      const gain = this.ctx.createGain()
      const pan = this.ctx.createStereoPanner()
      delay.delayTime.value = time
      gain.gain.value = level
      pan.pan.value = position
      floor.connect(delay).connect(gain).connect(pan).connect(this.bed)
      this.taps.push(delay, gain, pan)
    }
  }

  audible(on: boolean) {
    ramp(this.master.gain, on ? 0.82 : 0, this.ctx.currentTime, on ? 0.045 : 0.025)
  }

  duck(now: number, duration = 0.11) {
    ramp(this.bed.gain, 0.52, now, 0.025)
    this.bed.gain.setTargetAtTime(1, now + duration, 0.105)
  }

  // A struck rim has a quick, slightly sharp attack and inharmonic modes
  // that die away well before the bowl stops ringing.
  glass(note: Pick<Note, 'at' | 'bus' | 'hz' | 'pan' | 'gain' | 'length' | 'echo'>) {
    const { hz, length, gain } = note
    this.play({ ...note, hz: hz * 1.009, to: hz, slide: 0.019, attack: 0.002 })
    this.play({ ...note, hz: hz * 2.71, length: length * 0.32, gain: gain * 0.34 })
    this.play({ ...note, hz: hz * 4.08, length: length * 0.13, gain: gain * 0.19, attack: 0.001 })
  }

  play({
    at, hz, gain, length, bus = 'effect', wave = 'sine', pan = 0, panTo, cutoff,
    to, slide = length, attack = 0.003, hold = 0, swell, q = 1, echo, owner,
  }: Note) {
    if (this.count[bus] >= limits[bus]) return
    const ctx = this.ctx
    const env = ctx.createGain()
    const stereo = ctx.createStereoPanner()
    stereo.pan.setValueAtTime(pan, at)
    if (panTo !== undefined) stereo.pan.linearRampToValueAtTime(panTo, at + slide)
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
      if (cutoff) {
        const filter = ctx.createBiquadFilter()
        filter.frequency.setValueAtTime(cutoff[0], at)
        filter.frequency.exponentialRampToValueAtTime(cutoff[1], at + cutoff[2])
        filter.Q.value = q
        source.connect(filter).connect(env)
        nodes.push(filter)
      } else source.connect(env)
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
    else env.gain.exponentialRampToValueAtTime(gain * 0.001, end)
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
    if (owner === undefined && (!bus || bus === 'music')) this.clearEcho()
    for (const voice of this.voices) {
      if (bus && voice.bus !== bus) continue
      if (owner !== undefined && owner !== voice.owner) continue
      if (voice.at >= now) {
        voice.source.stop(now)
        this.remove(voice)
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
