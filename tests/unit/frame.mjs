import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../../public/lib/three.js'
import {
  phase,
  pose,
  scrollTrack,
  smoothEnabled,
  renderClock,
} from '../../src/presentation/viewer/motion.js'
import { construct } from '../../src/presentation/viewer/cameras.js'
import { place } from '../../src/presentation/viewer/viewer.js'

// Geometry is independent of glyph rasterization. Exercise the same production
// mesh builder without an external canvas dependency in the test environment.
const textContext = new Proxy({}, { get: (obj, k) => obj[k] ?? (() => {}) })
const cameras = [0, 1, 2].map((i) => construct(i, { getContext: () => textContext }))
test('all 12 assemblies have valid geometry, indices, UVs and bounding volumes', () => {
  const counts = new Set()
  for (const camera of cameras) {
    assert.equal(camera.parts.length, 4)
    counts.add(camera.parts[0].geometry.index.count)
    for (const mesh of camera.parts) {
      const geo = mesh.geometry
      for (const attr of Object.values(geo.attributes)) {
        assert.equal(attr.count, geo.attributes.position.count)
        assert.ok(attr.array.every(Number.isFinite))
      }
      assert.ok(geo.index.array.every((i) => i < geo.attributes.position.count))
      geo.computeBoundingSphere()
      assert.ok(geo.boundingSphere.radius > 0 && geo.boundingSphere.radius < 5)
    }
  }
  assert.equal(counts.size, 3)
})
test('a single camera change stays continuous at 30, 60 and 120 Hz in either direction', () => {
  for (const rate of [30, 60, 120])
    for (const [a, b] of [
      [0, 1],
      [1, 2],
      [2, 1],
      [1, 0],
    ]) {
      const track = scrollTrack()
      track.set(a)
      let last = a,
        max = 0
      const stops = new Set()
      for (let f = 0; f < rate * 1.5; f++) {
        const next = phase(track.step(b, (f * 1000) / rate)).shift
        assert.ok((next - last) * (b - a) >= -1e-6)
        max = Math.max(max, Math.abs(next - last))
        last = next
        stops.add(next.toFixed(5))
      }
      assert.equal(last, b)
      assert.ok(stops.size >= rate * 0.65)
      assert.ok(max < 2.2 / rate)
    }
})
test('an interrupted change reverses at the current pose and finishes without drift', () => {
  const track = scrollTrack()
  track.set(0)
  let p = 0
  for (let i = 0; i < 40; i++) p = track.step(2, i * 16.67)
  assert.ok(p > 0 && p < 2)
  const rev = track.step(0, 680)
  assert.ok(rev <= p && p - rev < 0.01)
  assert.ok(track.step(0, 1000) > 0)
  for (let i = 0; i < 90; i++) track.step(0, 1016 + i * 16.67)
  assert.equal(track.step(0, 6000), 0)
})
test('motion defaults on, supports a saved pause and holds stationary poses', () => {
  assert.equal(smoothEnabled(null), true)
  assert.equal(smoothEnabled('smooth'), true)
  assert.equal(smoothEnabled('reduced'), false)
  for (let i = 0; i < 3; i++) {
    assert.equal(phase(i).selected, i)
    assert.equal(phase(i).shift, i)
  }
  for (let i = 0; i < 4; i++) assert.equal(phase(3 + i / 3).step, i)
})
test('hero and exploded views fit desktop, tablet and phone screens', () => {
  const v = new T.Vector3()
  for (const [w, h] of [
    [1440, 900],
    [1920, 940],
    [1024, 720],
    [717, 717],
    [375, 844],
    [320, 568],
    [600, 844],
    [844, 390],
    [568, 320],
    [620, 602],
  ]) {
    const mobile = w / h <= 0.8 || (w <= 640 && w < h),
      short = h <= 715 && h > w
    const base = mobile
      ? Math.min(w * (short ? 0.88 : 0.96), h * (short ? 0.5 : 0.54))
      : Math.min(w * 0.568, h * (h <= 605 ? 0.78 : 0.91))
    const cy = h * (mobile ? (short ? 0.31 : 0.32) : 0.47)
    for (const t of [
      0, 0.2, 0.32, 0.5, 0.66, 0.8, 1, 1.2, 1.32, 1.5, 1.66, 1.8, 2, 2.45, 2.8, 3, 3.35, 3.7, 4,
    ])
      for (let i = 0; i < 3; i++) {
        const state = phase(t),
          camera = cameras[i]
        const p = pose(i, state, w, h, base, cy, mobile)
        if (!p.visible) continue
        place(camera, p)
        camera.root.updateMatrixWorld(true)
        let left = w,
          right = 0,
          low = 0,
          top = h
        for (const mesh of camera.parts) {
          const pos = mesh.geometry.attributes.position
          for (let n = 0; n < pos.count; n++) {
            v.fromBufferAttribute(pos, n).applyMatrix4(mesh.matrixWorld)
            const k = ((p.size / 6.8) * 15) / (15 - v.z),
              x = p.x + v.x * k,
              y = p.y - v.y * k
            left = Math.min(x, left)
            right = Math.max(x, right)
            top = Math.min(y, top)
            low = Math.max(y, low)
          }
        }
        const report = [w, t, left, right, top, low].map((x) => Number(x.toFixed(2))).join(' ')
        if (process.env.BOUNDS) console.log(report)
        assert.ok(left >= 0 && right <= w && top > 0 && low < h, report)
      }
  }
})
import { direct, moments, printSetup } from '../../src/presentation/viewer/direction.js'
test('reversible film, print and lens camera moves, including the handoff points', () => {
  for (const [w, h] of [
    [1400, 800],
    [375, 844],
    [730, 742],
  ]) {
    const portrait = w / h <= 0.8
    const base = w * (portrait ? 0.96 : 0.568),
      cy = h * (portrait ? 0.32 : 0.47)
    const at = (q, i, on = true) => {
      const s = phase(q)
      const p = pose(i, s, w, h, base, cy, portrait)
      return direct(p, i, s, w, h, base, cy, portrait, q, on)
    }
    for (let j = 0; j <= 500; j++) {
      const q = j / 100,
        s = phase(q),
        k = moments(s.shift, q)
      const positions = [0, 1, 2].map((i) => at(q, i))
      assert.ok(positions.every((p) => p.size > 0 && [p.x, p.y, p.turn, p.size].every(Number.isFinite)))
      if (s.shift < 0.14 || s.shift > 0.86) {
        assert.ok(positions.some((p) => p.visible) || k.passage > 0.9)
      }
      if (q < 4) assert.ok(at(q, s.selected, false).visible)
    }
    const instant = at(1.5, 1),
      config = printSetup(w, h, portrait)
    assert.equal(instant.straight, 1)
    assert.equal(instant.x, w / 2)
    assert.equal(instant.size, config.width)
    assert.equal(instant.y, config.y)
    assert.ok(config.slot + (config.filmWidth * 7) / 6 < h * 0.76)
    const lens = at(4.66, 2)
    assert.equal(lens.straight, 1)
    assert.ok(Math.abs(lens.x + lens.size * 0.0946 - w / 2) < 0.0001)
    assert.equal(moments(2, 5).view, 1)
    assert.equal(moments(2, 4).passage, 0)
  }
})

import { studioPose } from '../../src/presentation/viewer/motion.js'
test('camera presets fit the shop on a phone, tablet and laptop', () => {
  const point = new T.Vector3()
  for (const [w, h] of [
    [305, 342],
    [390, 342],
    [553, 483],
    [480, 740],
    [704, 706],
    [792, 631],
  ]) {
    for (const [index, camera] of cameras.entries()) {
      const { yaw, pitch } = camera.info
      for (const [turn, tilt] of [
        [0, 0],
        [-yaw, -pitch],
        [-yaw, Math.PI / 2 - pitch],
        [Math.PI - yaw, -pitch],
      ]) {
        const view = studioPose(index, w, h, turn, tilt)
        place(camera, view)
        camera.root.updateMatrixWorld(true)
        let left = w,
          right = 0,
          top = h,
          low = 0
        for (const mesh of camera.parts) {
          const pos = mesh.geometry.attributes.position
          for (let i = 0; i < pos.count; i++) {
            point.fromBufferAttribute(pos, i).applyMatrix4(mesh.matrixWorld)
            const k = ((view.size / 6.8) * 15) / (15 - point.z)
            const x = view.x + point.x * k,
              y = view.y - point.y * k
            left = Math.min(left, x)
            right = Math.max(right, x)
            top = Math.min(top, y)
            low = Math.max(low, y)
          }
        }
        const report = [index, w, h, turn, tilt, left, right, top, low]
          .map((n) => n.toFixed(1))
          .join(' ')
        assert.ok(left > 0 && right < w && top > 35 && low < h - 65, report)
      }
    }
  }
})
