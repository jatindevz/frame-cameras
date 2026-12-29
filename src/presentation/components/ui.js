export const specs = (p) =>
  '<dl>' +
  [
    ['Format', p.format],
    ['Lens', p.lens],
    ['Focus', p.focus],
    ['Body weight', p.weight],
  ]
    .map(([key, value]) => '<div><dt>' + key + '</dt><dd>' + value + '</dd></div>')
    .join('') +
  '</dl>'

// The stand-alone edition includes its own image sources.
const files = new Map()
export function art(name) {
  if (!files.has(name))
    files.set(
      name,
      document.querySelector('[data-art="' + name + '"]')?.src || 'media/' + name + '.webp',
    )
  return files.get(name)
}
export const icon = (id) => '<svg aria-hidden="true"><use href="#' + id + '"/></svg>'
export const $ = (s) => document.querySelector(s)
export const all = (s) => Array.from(document.querySelectorAll(s))
