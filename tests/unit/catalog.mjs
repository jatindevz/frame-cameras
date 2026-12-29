import { test } from 'node:test'
import assert from 'node:assert/strict'
import { statSync } from 'node:fs'
import { entries, price, products, projects, sku } from '../../src/domain/catalog.js'
import { loadBag, summarize } from '../../src/application/bag.js'
import { storedShots, label } from '../../src/presentation/pages/studio.js'

test('each camera has two distinct packages with independent quantities', () => {
  assert.equal(entries.length, 6)
  assert.equal(new Set(entries.map((e) => e.sku)).size, 6)
  for (const e of entries) {
    assert.equal(e.sku, sku(e.i, e.kit))
    assert.equal(e.price, price(e.i, e.kit))
    const cart = loadBag(JSON.parse(JSON.stringify({ [e.sku]: 2 })))
    const { lines, total, count } = summarize(cart)
    assert.equal(lines.length, 1)
    assert.equal(lines[0].kit, e.kit)
    assert.equal(count, 2)
    assert.equal(total, e.price * 2)
  }
  const { total, count } = summarize(loadBag({ analog: 1, 'analog-kit': 2 }))
  assert.equal(total, 24999 + 2 * 27998)
  assert.equal(count, 3)
})
test('the original three camera bag survives the update and emptying it stays final', () => {
  assert.deepEqual(loadBag(null, [3, 2, 1]), { analog: 3, instant: 2, digital: 1 })
  assert.deepEqual(loadBag({}, [3, 2, 1]), {})
  assert.deepEqual(loadBag({ unknown: 1, analog: -1, instant: 1.2, digital: 200 }), { digital: 99 })
})
test('each story has a local scene and three frames', () => {
  assert.equal(projects.length, products.length)
  for (const p of projects) {
    assert.equal(p.frames.length, 3)
    assert.ok(statSync('public/media/' + p.slug + '.webp').size > 10000)
  }
  for (const name of ['roll', 'travel'])
    assert.ok(statSync('public/media/' + name + '.webp').size > 10000)
})
test('saved compositions have valid crops, locations and colour treatments', () => {
  const shot = { index: 2, id: 123, focal: 35, mode: 1, x: -0.2, y: 0.1 }
  assert.equal(label(shot), 'Tokyo · 35 mm · Warm')
  assert.deepEqual(
    storedShots([
      shot,
      null,
      { ...shot, focal: 48 },
      { ...shot, mode: 8 },
      { ...shot, x: 1.5 },
      { ...shot, index: 4 },
      { ...shot, y: Infinity },
    ]),
    [shot],
  )
  assert.deepEqual(storedShots(null), [])
  assert.equal(storedShots(Array(65).fill(shot)).length, 60)
})
