import {
  Color, CylinderGeometry, Mesh, MeshBasicMaterial, OrthographicCamera,
  RingGeometry, Scene, WebGLRenderer,
} from 'three'
import {
  CAMERA_PITCH, MAX_PIXEL_RATIO, PALETTE, ROOF, SURFACES,
  type ArtModule, type Surface,
} from '../shared'

export function createArt(canvas: HTMLCanvasElement): ArtModule {
  const renderer = new WebGLRenderer({ canvas, antialias: true })
  const scene = new Scene()
  scene.background = new Color(PALETTE.aubergine)
  const camera = new OrthographicCamera(-1, 1, 1, -1, 0.1, 100)
  const pitch = CAMERA_PITCH * Math.PI / 180
  camera.position.set(0, 40 * Math.sin(pitch), 40 * Math.cos(pitch))
  camera.lookAt(0, 0, 0)

  const materials = new Map<Surface, MeshBasicMaterial>()
  function material(surface: Surface) {
    let ink = materials.get(surface)
    if (!ink) {
      ink = new MeshBasicMaterial({ color: PALETTE[SURFACES[surface]] })
      materials.set(surface, ink)
    }
    return ink
  }

  const tailor = new Mesh(new CylinderGeometry(0.32, 0.55, 0.8, 8), material('coat'))
  const hat = new Mesh(new CylinderGeometry(0.4, 0.45, 0.24, 8), material('porcelain'))
  hat.position.y = 0.5
  tailor.add(hat)
  const knot = new Mesh(new RingGeometry(0.3, 0.42, 6), material('thread'))
  knot.rotation.x = -Math.PI / 2
  scene.add(tailor, knot)

  return {
    material,
    render(room, frame) {
      if (room.parent !== scene) scene.add(room)
      const { clientWidth: w, clientHeight: h } = canvas
      if (!w || !h) return
      const ratio = Math.min(devicePixelRatio, MAX_PIXEL_RATIO)
      if (canvas.width !== Math.floor(w * ratio) || canvas.height !== Math.floor(h * ratio)) {
        renderer.setPixelRatio(ratio)
        renderer.setSize(w, h, false)
        const half = Math.max(ROOF.depth * Math.sin(pitch), ROOF.width * h / w) * 0.65
        camera.top = half
        camera.bottom = -half
        camera.right = half * w / h
        camera.left = -camera.right
        camera.updateProjectionMatrix()
      }
      const player = frame.actors.find(actor => actor.kind === 'tailor')
      if (player) tailor.position.set(player.pos.x, 0.4, player.pos.z)
      knot.visible = !!frame.knot
      if (frame.knot) knot.position.set(frame.knot.at.x, 0.02, frame.knot.at.z)
      knot.scale.setScalar(1 + 0.15 * Math.sin(performance.now() / 240))
      renderer.render(scene, camera)
    },
    dispose() {
      for (const mesh of [tailor, hat, knot]) mesh.geometry.dispose()
      for (const ink of materials.values()) ink.dispose()
      renderer.dispose()
    },
  }
}
