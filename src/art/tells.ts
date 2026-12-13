import { Color, Group, Mesh, PlaneGeometry, ShaderMaterial, Vector2 } from 'three'
import type { Frame, GameEvent, Shape } from '../shared'
import { bearing, clamp, distance, heading } from './blocks'
import { ink } from './print'

// Signed distances in metres. The border always stays on the true footprint,
// independently of the closing ring and motion of the hatch marks.
const fragmentShader = /* glsl */ `
  varying vec2 p;
  uniform vec2 extent;
  uniform vec3 red, black;
  uniform float mode, progress, spread, dissolve, launch;

  void main() {
    float r = extent.x*.5;
    float len = extent.y;
    vec2 v = p + vec2(0., len*.5);
    float edge, stripe, chase;
    if (mode < .5) {
      edge = r - length(vec2(p.x, max(0., abs(p.y)-len*.5+r)));
      stripe = (v.y - abs(p.x)) * 1.9;
      chase = abs(v.y - progress*len);
    } else if (mode < 1.5) {
      edge = r - length(p);
      stripe = atan(p.y,p.x)*5.093 + edge*1.1;
      chase = abs(length(p) - r*(1.-progress));
    } else {
      float outer = cos(spread)*abs(v.x) - sin(spread)*v.y;
      edge = min(-outer, len - length(v));
      stripe = (v.y + abs(p.x)) * 1.7;
      chase = abs(v.y-progress*len);
    }
    if (edge < 0.) discard;
    float band = step(.51, fract(stripe - progress*1.5));
    float trim = mode > 1.5 ? .129 : .17;
    float ray = mode > 1.5 ? step(abs(p.x),.072) : 0.;
    float mark = max(ray, step(edge,trim));
    float alpha = mix(mode > 1.5 ? .19 : .31, .96, mark);
    vec3 color = mix(red,black,band*.33);
    color = mix(color, mix(black,red,band), mark);
    if (edge < .035 || chase < .066 || ray > .5 && band > .5) {
      color = red; alpha = 1.;
    }
    if (dissolve > 0.) {
      if (fract(floor(p.x*9.)*.31+floor(p.y*12.)*.73) < dissolve) discard;
      color = mix(black, vec3(.74,.64,.86), mark);
      alpha *= 1.-dissolve;
    }
    gl_FragColor = vec4(mix(color,vec3(1.,.48,.24),launch),alpha);
    #include <colorspace_fragment>
  }`

function projection(geometry: PlaneGeometry) {
  const uniforms = {
    extent: { value: new Vector2() },
    mode: { value: 0 },
    spread: { value: 0 },
    progress: { value: 0 },
    dissolve: { value: 0 },
    launch: { value: 0 },
    red: { value: new Color(ink.vermilion) },
    black: { value: new Color(ink.black) },
  }
  const mesh = new Mesh(
    geometry,
    new ShaderMaterial({
      uniforms,
      depthWrite: false,
      transparent: true,
      fragmentShader,
      vertexShader: `varying vec2 p; uniform vec2 extent;
      void main() {
        p = position.xz * extent;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
      }`,
    }),
  )
  mesh.renderOrder = 4
  mesh.visible = false
  return {
    mesh,
    draw(shape: Shape, progress: number, dissolve: number, launch: number) {
      let w: number, d: number
      mesh.visible = true
      uniforms.progress.value = progress
      uniforms.dissolve.value = dissolve
      uniforms.launch.value = launch
      if (shape.type === 'line') {
        const { a, b, width } = shape
        w = width
        d = distance(a, b) + width
        mesh.position.set((a.x + b.x) / 2, 0.086, (a.z + b.z) / 2)
        mesh.rotation.y = bearing(a, b)
        uniforms.mode.value = 0
      } else if (shape.type === 'disc') {
        w = d = shape.radius * 2
        mesh.position.set(shape.at.x, 0.086, shape.at.z)
        mesh.rotation.y = 0
        uniforms.mode.value = 1
      } else {
        w = 2 * shape.range * Math.sin(shape.spread / 2)
        d = shape.range
        mesh.position.set(shape.at.x + (shape.dir.x * d) / 2, 0.086, shape.at.z + (shape.dir.z * d) / 2)
        mesh.rotation.y = heading(shape.dir)
        uniforms.mode.value = 2
        uniforms.spread.value = shape.spread / 2
      }
      mesh.scale.set(w, 1, d)
      uniforms.extent.value.set(w, d)
    },
  }
}

export class Tells {
  readonly root = new Group()
  private geometry = new PlaneGeometry().rotateX(-Math.PI / 2)
  private pool = Array.from({ length: 8 }, () => projection(this.geometry))
  private last = new Map<number, Shape>()
  private echoes: { shape: Shape; time: number; cancel: boolean }[] = []

  constructor() {
    for (const item of this.pool) this.root.add(item.mesh)
  }

  reset() {
    this.last.clear()
    this.echoes.length = 0
  }

  draw(frame: Frame, events: readonly GameEvent[], time: number) {
    for (const e of events) {
      if (e.type === 'windup') this.last.set(e.id, e.shape)
      if (e.type === 'cancel' || e.type === 'fire') {
        const shape = e.type === 'fire' ? e.shape : this.last.get(e.id)
        if (shape) this.echoes.push({ shape, time, cancel: e.type === 'cancel' })
      }
    }
    this.last.clear()
    let n = 0
    for (const { id, tell } of frame.actors) {
      if (!tell) continue
      this.last.set(id, tell.shape)
      this.pool[n++]?.draw(tell.shape, clamp(1 - tell.remaining / tell.duration), 0, 0)
    }
    for (let i = this.echoes.length - 1; i >= 0; i--) {
      const echo = this.echoes[i]!
      const fade = (time - echo.time) / (echo.cancel ? 0.14 : 0.085)
      if (fade >= 1) this.echoes.splice(i, 1)
      else this.pool[n++]?.draw(echo.shape, 1, Math.max(0.005, fade), echo.cancel ? 0 : 1 - fade)
    }
    for (; n < this.pool.length; n++) this.pool[n]!.mesh.visible = false
  }

  dispose() {
    this.reset()
    this.geometry.dispose()
    for (const item of this.pool) item.mesh.material.dispose()
    this.root.clear()
  }
}
