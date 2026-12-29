import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, statSync } from 'node:fs'
test('each model, thumbnail, lens scene and font asset is packaged', () => {
  for (const p of ['analog', 'digital', 'instant']) {
    for (const suffix of ['', '-sm'])
      assert.ok(statSync('dist/media/' + p + suffix + '.webp').size > 10000)
  }
  const markup = readFileSync('dist/index.html', 'utf8')
  for (const [, src] of markup.matchAll(/(?:src|href)="((?!#)[^"]+)"/g))
    assert.ok(statSync('dist/' + src).isFile())
})
import { readdirSync } from 'node:fs'
import { smoothEnabled } from '../../dist/motion.js'
import { comparison, product } from '../../dist/shopping.js'
import { projects, products } from '../../dist/catalog.js'
import { article } from '../../dist/journal.js'
test('built collection starts with motion on and keeps the pause option', () => {
  assert.equal(smoothEnabled(null), true)
  assert.equal(smoothEnabled('reduced'), false)
  const html = readFileSync('dist/index.html', 'utf8')
  assert.match(html, /id="motion"[^>]*aria-checked="true"/)
  assert.doesNotMatch(readFileSync('dist/main.js', 'utf8'), /prefers-reduced-motion/)
})
test('every local module and worker reference is available in the static export', () => {
  for (const file of readdirSync('dist').filter((name) => name.endsWith('.js'))) {
    const js = readFileSync('dist/' + file, 'utf8')
    for (const [, path] of js.matchAll(/['"](\.\.?\/[\w./-]+\.js)['"]/g)) {
      assert.match(path, /^\.\//)
      assert.ok(statSync('dist/' + path).isFile())
    }
  }
})
test('all product pages, both kits and photo essays cross-link', () => {
  globalThis.document = { querySelector: () => null }
  try {
    const cards = comparison()
    products.forEach((p, i) => {
      assert.ok(cards.includes('#/camera/' + p.id))
      assert.ok(article(i).includes('#/camera/' + p.id))
      for (const kit of [false, true]) {
        const page = product(i, kit)
        assert.ok(page.includes('#/journal/' + projects[i].slug))
        assert.ok(page.includes('data-add="' + p.id + (kit ? '-kit' : '') + '"'))
      }
    })
  } finally {
    delete globalThis.document
  }
})
