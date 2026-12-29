import * as T from '../../../public/lib/three.js'
import { assemble, construct } from './cameras.js'
import { reel } from './reel.js'
import { mix } from './motion.js'

export function place(model, p) {
  const { root, info } = model
  const i = Number(info.name.at(-1)) - 1
  const t = p.inside
  const moving = Math.min(1, Math.abs(p.delta))
  const scale = [0.95, 0.927, 0.897][i] * (1 - moving * 0.18) * (1 - 0.12 * p.split)
  root.scale.setScalar(scale)
  root.position.set(i === 2 ? 0.235 : 0, i === 2 ? 0.19 : 0.033, 0)
  root.rotation.set(
    mix(info.pitch, 0.16, t) + p.tilt,
    mix(info.yaw, -1.04, t) + p.turn,
    p.studio ? 0 : mix(info.roll, -0.127, t) + p.delta * 0.2,
    'ZXY',
  )
  if (p.straight) {
    const f = p.straight
    const r = root.rotation
    root.rotation.set(mix(r.x, 0, f), mix(r.y, 0, f), mix(r.z, 0, f), 'ZXY')
  }
  model.split(p.split)
}
export async function start(canvas, order, fail) {
  const gl = canvas.getContext('webgl2', {
    alpha: true,
    antialias: true,
    powerPreference: 'high-performance',
  })
  if (!gl) throw Error('WebGL unavailable')
  const renderer = new T.WebGLRenderer({ canvas, context: gl, alpha: true, antialias: true })
  renderer.autoClear = false
  renderer.debug.onShaderError = () => {
    throw Error('Could not compile the camera materials')
  }
  const cam = new T.PerspectiveCamera(30, 1, 0.08, 80)
  cam.position.z = 15
  const models = [],
    strip = reel(renderer)
  let worker,
    closed = false
  function dispose() {
    if (closed) return
    closed = true
    strip.dispose()
    worker?.terminate()
    models.forEach((m) => m.dispose())
    renderer.dispose()
  }
  canvas.addEventListener('webglcontextlost', () => {
    if (!closed) {
      dispose()
      fail()
    }
  })
  async function prepare() {
    if (!window.Worker || !window.OffscreenCanvas) throw Error('No workers')
    const pending = new Promise((resolve, reject) => {
      worker = new Worker(new URL('./build-worker.js', import.meta.url), { type: 'module' })
      worker.onerror = (e) => {
        e.preventDefault()
        reject(Error('Worker unavailable'))
      }
      worker.onmessage = ({ data: { id, buffers, surface } }) => {
        try {
          const parts = buffers.map(({ attributes, index }) => {
            const g = new T.BufferGeometry()
            for (const [name, [array, size]] of Object.entries(attributes))
              g.setAttribute(name, new T.BufferAttribute(array, size))
            g.setIndex(new T.BufferAttribute(index, 1))
            return g
          })
          const tex = new T.CanvasTexture(surface)
          tex.anisotropy = 4
          models[id] = assemble(id, tex, parts)
          if (models.filter(Boolean).length === 3) resolve()
        } catch (e) {
          reject(e)
        }
      }
      worker.postMessage(order)
    })
    try {
      await pending
    } finally {
      worker?.terminate()
    }
  }
  try {
    await prepare()
  } catch {
    await document.fonts.ready
    for (const id of order) {
      if (!models[id]) models[id] = construct(id, document.createElement('canvas'))
      await new Promise((resolve) => setTimeout(resolve, 8))
    }
  }
  if (closed) throw Error('Context lost')
  // Prime every mesh and texture once, including the cameras off screen.
  for (const model of models) {
    renderer.initTexture(model.atlas)
    for (const part of model.parts) part.geometry.computeBoundingSphere()
  }
  let w,
    h,
    ratio,
    slow = 0,
    quality = 1
  function resize(width, height) {
    w = width
    h = height
    ratio = Math.min(devicePixelRatio, 1.75, 2250 / w, Math.sqrt(2150000 / (w * h))) * quality
    renderer.setDrawingBufferSize(w, h, ratio)
  }
  function draw(poses, exposure = 0) {
    if (closed) return
    renderer.clear()
    poses.forEach((p, i) => {
      if (!p.visible) return
      const model = models[i]
      place(model, p)
      // Write the nearest opaque surface to depth first. At macro scale
      // the body sits entirely behind the front barrel in the central view.
      const macro = p.zoom && p.size > Math.hypot(w, h) * 2.18
      model.parts.forEach((mesh, j) => {
        mesh.renderOrder = p.zoom ? 3 - j : j
        mesh.visible = !macro || j > 1
      })
      // Shift the projection, rather than moving the object through a wide-angle frustum.
      cam.fov = (2 * Math.atan((6.8 * h) / (30 * p.size)) * 180) / Math.PI
      cam.setViewOffset(w, h, w / 2 - p.x, h / 2 - p.y, w, h)
      renderer.render(model.root, cam)
    })
    return strip.draw(exposure, w, h)
  }
  return {
    draw,
    resize,
    dispose,
    orientation: (i) => models[i].info,
    monitor(dt) {
      if (quality <= 0.54) return
      slow = dt > 36 ? slow + 1 : Math.max(0, slow - 0.6)
      if (slow >= 6) {
        quality *= 0.78
        slow = 0
        resize(w, h)
      }
    },
  }
}
