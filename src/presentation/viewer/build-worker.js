import { construct } from './cameras.js'
// Assemble, batch and label the moving parts away from the scroll thread.
self.onmessage = async ({ data: order }) => {
  try {
    const font = new FontFace('Inter', 'url(./lib/inter.woff2)', { weight: '100 900' })
    await font.load()
    self.fonts.add(font)
  } catch {}
  for (const id of order) {
    const surface = new OffscreenCanvas(1, 1)
    const model = construct(id, surface)
    const bitmap = await createImageBitmap(surface, {
      imageOrientation: 'flipY',
      premultiplyAlpha: 'none',
    })
    const transfer = [bitmap]
    const buffers = model.parts.map(({ geometry: g }) => {
      const attributes = {}
      for (const [name, a] of Object.entries(g.attributes)) {
        attributes[name] = [a.array, a.itemSize]
        transfer.push(a.array.buffer)
      }
      transfer.push(g.index.array.buffer)
      return { attributes, index: g.index.array }
    })
    self.postMessage({ id, buffers, surface: bitmap }, transfer)
  }
}
