import * as T from '../../../public/lib/three.js'
import { smooth } from './motion.js'

// A continuous strip of six exposures. The camera looks at a flexible
// sheet, with the near emulsion sliding faster than the receding ends.
function stock(image) {
  const surface = document.createElement('canvas')
  const step = 512
  surface.width = step * 6
  surface.height = 512
  const c = surface.getContext('2d')
  c.fillStyle = '#190e0b'
  c.fillRect(0, 0, surface.width, 512)
  for (let i = 0; i < 6; i++) {
    const x = i * step
    c.drawImage(image, (i % 3) * 512 + 4, Math.floor(i / 3) * 512 + 49, 504, 414, x + 8, 55, 496, 405)
    c.font = 'bold 14px monospace'
    c.fillStyle = '#ffb261'
    c.fillText('F R A M E     4 0 0', x + 44, 47)
    c.fillText('0' + (i + 1) + ' ▶', x + 388, 47)
    c.fillText('35 MM        0' + (i + 1) + ' A', x + 300, 478)
    c.fillStyle = '#7f4323'
    c.fillRect(x, 2, 512, 1)
    c.fillRect(x, 509, 512, 1)
    for (let k = 0; k < 10; k++)
      for (const y of [9, 483]) {
        c.save()
        c.globalCompositeOperation = 'destination-out'
        c.beginPath()
        c.roundRect(x + 13 + k * 51.2, y, 24, 20, 3)
        c.fill()
        c.restore()
      }
  }
  const map = new T.CanvasTexture(surface)
  map.colorSpace = T.SRGBColorSpace
  map.wrapS = T.RepeatWrapping
  map.anisotropy = 4
  return map
}

export function reel(renderer) {
  const image = document.querySelector('#negatives')
  const camera = new T.PerspectiveCamera(40, 1, 0.02, 60)
  camera.position.z = 6
  const material = new T.MeshBasicMaterial({ side: T.DoubleSide, alphaTest: 0.5, vertexColors: true })
  const geometry = new T.PlaneGeometry(1, 1, 96, 10)
  const { position, uv } = geometry.attributes
  const shading = new T.BufferAttribute(new Float32Array(position.count * 3), 3)
  geometry.setAttribute('color', shading)
  const roll = new T.Mesh(geometry, material)
  roll.frustumCulled = false
  let disposed = false
  function finish() {
    if (disposed || !image.naturalWidth || material.map) return
    material.map = stock(image)
    renderer.initTexture(material.map)
    material.needsUpdate = true
  }
  if (image.complete) finish()
  else image.addEventListener('load', finish, { once: true })
  return {
    draw(t, w, h) {
      if (t <= 0.12 || t >= 0.88 || !material.map) return false
      const a = (t - 0.12) / 0.76
      const swing = a - 0.5
      const rise = 1 - smooth(a, 0, 0.382) - smooth(a, 0.62, 1)
      const aspect = w / h
      const size = Math.min(1.92, aspect * 3.04)
      const extent = 3.14 * aspect + 1.35
      const length = (2 * extent) / size
      camera.aspect = aspect
      camera.updateProjectionMatrix()
      for (let i = 0; i < position.count; i++) {
        const x = ((i % 97) / 96 - 0.5) * 2
        const y = 0.5 - Math.floor(i / 97) / 10
        const s = x * extent
        const bend = x * 2.48 + swing * 4
        const turn = 0.18 * Math.sin(bend * 1.4) - 0.52 * swing
        const z = 0.45 + Math.cos(bend) * 0.44 - 1.24 * x * x + 0.22 * y * Math.sin(bend)
        const cy = 0.55 * Math.sin(bend + 0.5) + 0.11 * s - 3.85 * rise - 0.24
        position.setXYZ(i, s - y * size * turn, cy + y * size * Math.cos(turn), z)
        uv.setXY(i, (1.5 + x * 0.5 * length + 3.8 * swing) / 6, 0.5 + y)
        const factor = 0.96 - 0.36 * x * x + 0.12 * Math.cos(bend * 2.4)
        shading.setXYZ(i, factor, factor * 0.97, factor * 0.91)
      }
      position.needsUpdate = uv.needsUpdate = shading.needsUpdate = true
      renderer.clearDepth()
      renderer.render(roll, camera)
      return true
    },
    dispose() {
      disposed = true
      image.removeEventListener('load', finish)
      material.map?.dispose()
      geometry.dispose()
      material.dispose()
    },
  }
}
