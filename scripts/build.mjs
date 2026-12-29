import { cpSync, existsSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { basename, dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../', import.meta.url))
const dist = join(root, 'dist')
const src = join(root, 'src')
const assets = join(root, 'public')
const files = new Map()

for (const file of readdirSync(src, { recursive: true })) {
  if (!/\.(js|html|css)$/.test(file)) continue
  const name = basename(file)
  if (files.has(name) || existsSync(join(assets, name))) throw Error('Output conflict for ' + file)
  files.set(name, join(src, file))
}

// Keep the page, module worker and styles together at the site root.
// Resolve each local JS reference against the layer that imports it.
function flatten(path) {
  const source = readFileSync(path, 'utf8')
  if (!path.endsWith('.js')) return source
  return source.replace(/(['"])(\.\.?\/[\w./-]+\.js)\1/g, (_, quote, specifier) => {
    const target = resolve(dirname(path), specifier)
    const file = basename(target)
    if (files.get(file) === target) return quote + './' + file + quote
    const lib = relative(assets, target).replaceAll('\\', '/')
    if (lib.startsWith('lib/') && existsSync(target)) return quote + './' + lib + quote
    throw Error('Unknown module ' + specifier + ' in ' + path)
  })
}
rmSync(dist, { recursive: true, force: true })
cpSync(assets, dist, { recursive: true })
for (const [name, path] of files) writeFileSync(join(dist, name), flatten(path))
console.log('Built ' + files.size + ' source files with local photography, fonts and WebGL libraries.')
