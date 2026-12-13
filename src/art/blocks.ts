import {
  AdditiveBlending,
  BoxGeometry,
  Color,
  ConeGeometry,
  CylinderGeometry,
  DoubleSide,
  DynamicDrawUsage,
  Euler,
  Group,
  IcosahedronGeometry,
  InstancedMesh,
  Matrix4,
  MeshBasicMaterial,
  OctahedronGeometry,
  PlaneGeometry,
  Quaternion,
  ShaderMaterial,
  RingGeometry,
  TorusGeometry,
  Vector3,
  type BufferGeometry,
  type Material,
} from 'three'
import { CAMERA_PITCH, type V } from '../shared'
import { type Press } from './print'

export const pitch = (CAMERA_PITCH * Math.PI) / 180
export const tau = Math.PI * 2
export const clamp = (t: number) => Math.min(1, Math.max(0, t))
export const ease = (t: number) => clamp(t) ** 2 * (3 - 2 * clamp(t))
export const mix = (a: number, b: number, t: number) => a + (b - a) * t
export const heading = (v: V) => Math.atan2(v.x, v.z)
export const distance = (a: V, b: V) => Math.hypot(b.x - a.x, b.z - a.z)
export const bearing = (a: V, b: V) => Math.atan2(b.x - a.x, b.z - a.z)
export const noise = (i: number) => {
  const n = Math.sin(i * 12.9898 + 3.027) * 43758.5453
  return n - Math.floor(n)
}

function shapes() {
  return {
    box: new BoxGeometry(),
    drum: new CylinderGeometry(0.5, 0.5, 1, 12),
    skirt: new CylinderGeometry(0.29, 0.5, 1, 10),
    thorn: new ConeGeometry(0.5, 1, 5),
    gem: new OctahedronGeometry(0.5),
    stone: new IcosahedronGeometry(0.5),
    hoop: new TorusGeometry(0.434, 0.066, 5, 18),
    disc: new RingGeometry(0, 0.5, 16).rotateX(-Math.PI / 2),
    ring: new RingGeometry(0.455, 0.5, 40).rotateX(-Math.PI / 2),
    badge: new PlaneGeometry(),
    plane: new PlaneGeometry().rotateX(-Math.PI / 2),
  }
}
type Block = keyof ReturnType<typeof shapes>
type Layer = 'form' | 'solid' | 'shadow' | 'aura' | 'ghost' | 'flare' | 'rain' | 'halo' | 'jewel'

class Batch {
  mesh: InstancedMesh
  constructor(group: Group, geo: BufferGeometry, paint: Material, order: number, capacity: number) {
    this.mesh = new InstancedMesh(geo, paint, capacity)
    this.mesh.renderOrder = order
    this.mesh.frustumCulled = false
    this.mesh.instanceMatrix.setUsage(DynamicDrawUsage)
    this.mesh.count = 0
    group.add(this.mesh)
  }

  finish() {
    const mesh = this.mesh
    mesh.visible = mesh.count > 0
    if (!mesh.visible) return
    for (const buffer of [mesh.instanceMatrix, mesh.instanceColor!]) {
      buffer.clearUpdateRanges()
      buffer.addUpdateRange(0, mesh.count * buffer.itemSize)
      buffer.needsUpdate = true
    }
  }
}

function flat(opacity = 1, overlay = false) {
  return new MeshBasicMaterial({
    side: DoubleSide,
    forceSinglePass: true,
    transparent: opacity < 1 || overlay,
    depthTest: !overlay,
    depthWrite: opacity === 1 && !overlay,
    opacity,
  })
}

// Pose small joint hierarchies directly into persistent instance buffers.
// No scene nodes are allocated per actor, particle, shot or individual petal.
export class Blocks {
  readonly root = new Group()
  private readonly shapes = shapes()
  private readonly paints: Record<Layer, Material>
  private readonly batches = new Map<string, Batch>()
  private readonly palette = new Map<string, Color>()
  private readonly stack = [new Matrix4()]
  private level = 0
  private readonly matrix = new Matrix4()
  private readonly rot = new Euler(0, 0, 0, 'YXZ')
  private readonly q = new Quaternion()
  private readonly pos = new Vector3()
  private readonly size = new Vector3()

  constructor(press: Press) {
    const halo = new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
      vertexShader: `varying vec2 p; varying vec3 hue;
        void main() {
          p = position.xz*2.;
          hue = instanceColor;
          // Always face the lens, even inside a rotated local frame.
          vec4 center = modelViewMatrix * instanceMatrix[3];
          center.xy += vec2(position.x,-position.z) * length(instanceMatrix[0].xyz);
          gl_Position = projectionMatrix * center;
        }`,
      fragmentShader: `varying vec2 p; varying vec3 hue;
        void main() {
          float light = max(0.,1.-length(p));
          gl_FragColor = vec4(hue, .61*light*light);
          #include <colorspace_fragment>
        }`,
    })
    this.paints = {
      halo,
      form: press.material('parts'),
      solid: flat(),
      shadow: flat(0.5),
      aura: flat(0.24),
      ghost: flat(0.5),
      flare: flat(1, true),
      jewel: flat(1, true),
      rain: flat(0.55),
    }
  }

  begin() {
    for (const batch of this.batches.values()) batch.mesh.count = 0
  }

  end() {
    for (const batch of this.batches.values()) batch.finish()
  }

  private transform(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    yaw: number,
    tilt: number,
    roll: number,
  ) {
    this.q.setFromEuler(this.rot.set(tilt, yaw, roll))
    this.matrix.compose(this.pos.set(x, y, z), this.q, this.size.set(w, h, d))
    return this.matrix.premultiply(this.stack[this.level]!)
  }

  push(x: number, y: number, z: number, yaw = 0, tilt = 0, roll = 0, scale = 1) {
    const mat = this.transform(x, y, z, scale, scale, scale, yaw, tilt, roll)
    this.level++
    const next = (this.stack[this.level] ??= new Matrix4())
    next.copy(mat)
  }

  pop() {
    this.level--
  }

  put(
    shape: Block,
    color: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    yaw = 0,
    tilt = 0,
    roll = 0,
    layer: Layer = 'form',
  ) {
    if (w <= 0 || h <= 0 || d <= 0) return
    const id = shape + layer
    let batch = this.batches.get(id)
    if (!batch) {
      const order = { form: 0, solid: 1, shadow: 2, aura: 3, ghost: 5, rain: 6, flare: 7, halo: 5, jewel: 8 }[layer]
      const capacity =
        layer === 'rain' || layer === 'halo' ? 640 : shape === 'box' || shape === 'gem' || shape === 'badge' ? 768 : 192
      batch = new Batch(this.root, this.shapes[shape], this.paints[layer], order, capacity)
      this.batches.set(id, batch)
    }
    const mesh = batch.mesh
    if (mesh.count >= mesh.instanceMatrix.count) return
    let pigment = this.palette.get(color)
    if (!pigment) this.palette.set(color, (pigment = new Color(color)))
    mesh.setMatrixAt(mesh.count, this.transform(x, y, z, w, h, d, yaw, tilt, roll))
    mesh.setColorAt(mesh.count++, pigment)
  }

  halo(color: string, x: number, y: number, z: number, size: number) {
    this.put('plane', color, x, y, z, size, 1, size, 0, 0, 0, 'halo')
  }

  line(color: string, x: number, z: number, x2: number, z2: number, y: number, width: number, layer: Layer = 'solid') {
    this.put(
      'plane',
      color,
      (x + x2) / 2,
      y,
      (z + z2) / 2,
      width,
      1,
      Math.hypot(x2 - x, z2 - z) + width * 0.25,
      Math.atan2(x2 - x, z2 - z),
      0,
      0,
      layer,
    )
  }

  dispose() {
    for (const batch of this.batches.values()) batch.mesh.dispose()
    this.batches.clear()
    this.root.clear()
    for (const shape of Object.values(this.shapes)) shape.dispose()
    for (const [name, mat] of Object.entries(this.paints)) if (name !== 'form') mat.dispose()
  }
}
