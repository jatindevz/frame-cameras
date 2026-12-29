import {
  phase,
  pose,
  studioPose,
  renderClock,
  spring,
  scrollTrack,
  smoothEnabled,
  mix,
  clamp,
  smooth,
} from '../viewer/motion.js'
import { direct, moments, printSetup } from '../viewer/direction.js'
import { products } from '../../domain/catalog.js'
import { viewfinder, shutter } from './studio.js'
import { store, notice } from './store.js'

const $ = (s) => document.querySelector(s),
  all = (s) => [...document.querySelectorAll(s)]
const stage = $('#stage'),
  handle = $('#handle'),
  caption = $('.collection-ui'),
  inside = $('.construction'),
  tools = $('.inside-tools')
const tabs = all('[data-pick]'),
  links = all('nav a'),
  sets = all('.set'),
  images = all('#fallback img'),
  story = $('.story')
const motion = $('#motion')
const portrait = matchMedia('(max-aspect-ratio:4/5),(max-width:640px) and (orientation:portrait)')
const layers = [
  [
    'Camera body',
    'The sensor sits behind the lens mount. It records the light that passes through the glass.',
  ],
  [
    'Lens mount',
    'A metal bayonet locks the lens to the body. The contacts carry power and focus commands.',
  ],
  [
    'Focus barrel',
    'The textured ring moves glass elements along the optical axis to bring a subject into focus.',
  ],
  [
    'Front element',
    'The curved glass gathers incoming light. Its coating softens reflections before they reach the sensor.',
  ],
]
const finder = $('#finder-panel'),
  opening = $('.portal'),
  frames = all('.print-card'),
  copies = $('.caption')
const ribbon = $('#ribbon'),
  stripTitle = $('.film-title')
for (const i of [5, 0, 1, 2, 3]) {
  const cell = document.createElement('i')
  cell.style.setProperty('--x', (i % 3) * 50 + '%')
  cell.style.setProperty('--y', i >= 3 ? '100%' : '0%')
  ribbon.append(cell)
}
const targetFor = (i) => Math.min(i, 3)
let preference
try {
  preference = localStorage.getItem('frame.motion')
} catch {}
const url = new URL(location.href)
if (url.searchParams.get('motion') === 'smooth') preference = 'smooth'
let animated,
  renderer,
  active = -1,
  part = -1,
  chapter = -1,
  prev = 0,
  animating = false,
  stopped = false,
  drag = null
let w,
  h,
  cy,
  size,
  target = 0,
  q = 0,
  prepared = false
const clock = renderClock(frame),
  travel = scrollTrack()
const spin = spring(24),
  tilt = spring(24)
let desired = 0,
  up = 0
const menus = $('header'),
  toggle = $('#toggle')
function menu(open) {
  menus.classList.toggle('menu', open)
  toggle.querySelector('use').setAttribute('href', open ? '#cross' : '#menu')
  toggle.setAttribute('aria-expanded', String(open))
}
toggle.onclick = () => menu(!menus.classList.contains('menu'))
window.addEventListener('pointerdown', (e) => {
  if (!e.target.closest('header')) menu(false)
})
window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') menu(false)
})
function syncMotion() {
  animated = smoothEnabled(preference)
  document.documentElement.classList.toggle('no-motion', !animated)
  motion.setAttribute('aria-checked', String(animated))
  motion.title = animated ? 'Turn smooth motion off' : 'Turn smooth motion on'
  clock.request()
}
motion.onclick = () => {
  preference = animated ? 'reduced' : 'smooth'
  if (url.searchParams.has('motion')) {
    url.searchParams.delete('motion')
    history.replaceState(null, '', url.pathname + url.search + location.hash)
  }
  try {
    localStorage.setItem('frame.motion', preference)
  } catch {}
  syncMotion()
}
function home() {
  desired = up = 0
  spin.set(spin.value - 2 * Math.PI * Math.round(spin.value / (2 * Math.PI)))
  $('#reset span').textContent = 'Drag to rotate'
  clock.request()
}
function go(index) {
  menu(false)
  home()
  const hash = index >= 5 ? '#viewfinder' : index >= 3 ? '#inside' : ''
  if (location.hash !== hash) history.replaceState(null, '', location.pathname + location.search + hash)
  const dest = h * index
  if (scrollY > 5.15 * h) travel.set(index)
  window.scrollTo({ top: dest, behavior: 'instant' })
  position()
}
function goLink(e) {
  if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
  if (!$('#pages').hidden) return
  const hash = e.currentTarget.hash
  if (!['#collection', '#inside', '#viewfinder', '#models'].includes(hash)) return
  e.preventDefault()
  menu(false)
  const anchor = $(hash)
  history.replaceState(
    null,
    '',
    location.pathname + location.search + (hash === '#collection' ? '' : hash),
  )
  if (hash === '#viewfinder') go(5)
  else if (hash === '#collection' || hash === '#inside') go(hash === '#inside' ? 3 : 0)
  else anchor.scrollIntoView({ behavior: animated ? 'smooth' : 'instant' })
}
all('a[href^="#"]').forEach((a) => a.addEventListener('click', goLink))
tabs.forEach((b, i) => (b.onclick = () => go(i)))
$('#prev').onclick = () => go((Math.round(clamp(target, 0, 2)) + 2) % 3)
$('#next').onclick = () => go((Math.round(clamp(target, 0, 2)) + 1) % 3)
$('#enter').onclick = () => go(5)
$('#scroll').onclick = () => go(targetFor(active + 1))
$('#reset').onclick = $('#rebuild').onclick = home
const sound = shutter(),
  view = viewfinder(sound, notice)
$('#details').onclick = () => {
  location.hash = '/camera/' + products[active].id
}

// Reparent the one canvas and its input target. Only the visible view renders.
let detail = null
const scene = $('#scene')
function fitProduct() {
  if (!detail) return
  const { node } = detail
  detail.width = node.clientWidth
  detail.height = node.clientHeight
  renderer?.resize(detail.width, detail.height)
  clock.request()
}
const paneSize = new ResizeObserver(fitProduct)
function mount(index, node) {
  if (index === null && !detail) return
  drag = null
  desired = up = 0
  spin.set(0)
  tilt.set(0)
  if (detail) {
    paneSize.disconnect()
    stage.insertBefore(scene, ribbon)
    stage.insertBefore(handle, caption)
    detail = null
    renderer?.resize(w, h)
    clock.request()
  }
  if (node) {
    node.append(scene, handle)
    handle.inert = false
    handle.removeAttribute('style')
    detail = { index, node }
    paneSize.observe(node)
    fitProduct()
    drawProduct()
  }
}
function drawProduct() {
  const { node, index, width, height } = detail
  const p = studioPose(index, width, height, spin.value, tilt.value)
  try {
    renderer?.draw(products.map((_, j) => (j === index ? p : { visible: false })))
  } catch {
    unavailable()
  }
  node.classList.toggle('ready', !!renderer)
}
function markAngle(n) {
  all('[data-angle]').forEach((btn, i) => btn.setAttribute('aria-pressed', String(i === n)))
}
function angle(n) {
  if (!detail || !renderer) return
  const { yaw, pitch } = renderer.orientation(detail.index)
  desired = (n === 3 ? Math.PI : 0) - (n ? yaw : 0)
  up = (n === 2 ? Math.PI / 2 : 0) - (n ? pitch : 0)
  spin.set(spin.value - 2 * Math.PI * Math.round((spin.value - desired) / (2 * Math.PI)))
  markAngle(n)
  clock.request()
}
function returnTo(hash) {
  chapter = -1
  prepared = false
  resize()
  if (hash === '#models') $('#models').scrollIntoView({ behavior: 'instant' })
  else if (hash === '#collection' || hash === '#inside' || hash === '#viewfinder')
    go(hash === '#collection' ? 0 : hash === '#inside' ? 3 : 5)
  else position()
  clock.request()
}
const steps = $('.steps')
layers.forEach(([label], i) => {
  const b = document.createElement('button')
  b.setAttribute('aria-label', label)
  b.title = label
  b.onclick = () => go(3 + i / 3)
  steps.append(b)
})
function select(i) {
  if (active === i) return
  if (active >= 0) sound('tick')
  active = i
  const p = products[i]
  $('#category').textContent = p.format
  $('#name').textContent = p.name
  $('#title').textContent = p.title
  $('#subtitle').textContent = p.accent
  $('#description').textContent = p.description
  $('#details').firstChild.nodeValue = 'Explore ' + p.name + ' '
  stage.dataset.set = p.id
  tabs.forEach((b, j) => b.setAttribute('aria-pressed', String(j === i)))
}
function updatePart(i) {
  if (part === i) return
  part = i
  $('.part h3').textContent = layers[i][0]
  $('.part p').textContent = layers[i][1]
  Array.from(steps.children).forEach((b, j) => b.setAttribute('aria-pressed', String(i === j)))
}
function position() {
  const page = window.scrollY / h
  target = clamp(page, 0, 5)
  const next =
    scrollY >= $('#models').offsetTop - h * 0.37
      ? 5
      : scrollY >= $('#journal-home').offsetTop - h * 0.37
        ? 3
        : page > 4.6
          ? 2
          : page >= 2.6
            ? 1
            : 0
  if (next !== chapter && $('#pages').hidden) {
    links.forEach((a, i) => a.setAttribute('aria-current', String(i === next)))
    chapter = next
  }
  document.body.classList.toggle('below', page > 5.01)
  if (page > 5.7) {
    travel.set(target)
    q = target
  }
  if (page <= 6.1) clock.request()
}
function resize() {
  const box = stage.getBoundingClientRect()
  if (w === box.width && h === box.height && prepared) return
  w = box.width
  h = box.height
  const computed = getComputedStyle(images[0])
  size = parseFloat(computed.width)
  cy = parseFloat(computed.top)
  prepared = true
  if (!detail) renderer?.resize(w, h)
  position()
}
function prints(n, mobile) {
  const { slot, filmWidth } = printSetup(w, h, mobile)
  const feed = smooth(n, 0.278, 0.525)
  const fan = smooth(n, 0.479, 0.697)
  const leave = smooth(n, 0.65, 0.94)
  const develop = smooth(n, 0.315, 0.558)
  const f = mix(filmWidth, Math.min(w * (mobile ? 0.526 : 0.284), h * 0.456), fan)
  const tall = f * 1.1667
  const mid = mix(slot + tall * (feed - 0.5), h * 0.506, fan)
  frames.forEach((el, i) => {
    const a = i === 0 ? -1 : i === 1 ? 1 : 0
    const s = leave * (0.94 + 0.06 * i)
    const focus = 1 - 0.15 * Math.abs(a) * fan - 0.19 * s
    const dx = a * f * fan * 0.78 - s * (w * 0.95 + f)
    const dy = mid + f * 0.036 * Math.abs(a) * fan - s * h * 0.23
    el.style.width = f + 'px'
    el.style.opacity = a ? fan : 1
    el.style.transform =
      'translate3d(' +
      dx +
      'px,' +
      dy +
      'px,0) translate(-50%,-50%) rotate(' +
      (a * 17 * fan - 3 * fan - s * 24) +
      'deg) scale(' +
      focus +
      ')'
    el.style.clipPath = feed < 1 ? 'inset(' + (1 - feed) * 100 + '% 0 0 0)' : 'none'
    el.firstChild.style.opacity = develop
  })
}
function paint(state) {
  if (detail) return drawProduct()
  const { shift, open, step, selected } = state
  const mobile = portrait.matches
  select(selected)
  updatePart(step)
  $('.sets').style.opacity = 1 - open * 0.88
  const { first, second, develop, passage, view } = moments(shift, q)
  const fade = 1 - smooth(open, 0.02, 0.58)
  const conceal = animated ? Math.max(first, second) : 0
  copies.style.opacity = 1 - conceal
  copies.inert = conceal > 0.58 || fade < 0.5
  const sky = $('.ink')
  sky.style.opacity = animated ? 0.77 * first + 0.47 * second : 0
  const expose = animated && shift > 0.11 && shift < 0.89
  const printActive = animated && develop > 0.27 && develop < 0.946
  $('.prints').hidden = !printActive
  if (printActive) prints(develop, mobile)
  stripTitle.style.opacity = expose ? smooth(shift, 0.39, 0.48) * (1 - smooth(shift, 0.55, 0.61)) : 0
  document.body.classList.toggle('overlap', conceal > 0.125 || (q > 4.2 && q < 4.96))
  $('.title-print').style.opacity = printActive
    ? smooth(develop, 0.28, 0.44) * (1 - smooth(develop, 0.65, 0.766))
    : 0
  const final = animated ? view : smooth(q, 4.12, 4.65)
  finder.style.visibility = final ? 'visible' : 'hidden'
  finder.style.opacity = final
  finder.inert = final < 0.67
  opening.hidden = !animated || !passage || final === 1
  if (!opening.hidden) {
    const r = Math.hypot(w, h) * (0.05 * passage + 0.48 * passage ** 2.7)
    opening.style.clipPath = 'circle(' + r + 'px at 50% 50%)'
    opening.firstChild.style.transform = 'scale(' + (1.32 - 0.32 * passage) + ')'
    opening.style.opacity = 1 - final * 0.72
  }
  const leaving = 1 - smooth(q, 4.025, 4.26)
  caption.style.opacity = fade
  caption.inert = fade < 0.5
  const progress = selected - shift
  story.style.transform = 'translate3d(' + (animated ? progress * 24 : 0) + 'px,0,0)'
  story.style.opacity = 1
  const visible = smooth(open, 0.5, 1) * leaving
  inside.style.opacity = tools.style.opacity = visible
  inside.inert = tools.inert = visible < 0.55
  const poses = sets.map((backdrop, i) => {
    const p = pose(i, state, w, h, size, cy, mobile, spin.value, tilt.value)
    direct(p, i, state, w, h, size, cy, mobile, q, animated)
    if (!animated) {
      p.turn = spin.value
      p.tilt = tilt.value
    }
    p.zoom = q > 4.5 && animated
    const rel = i - shift
    const reveal = i === 0 ? 1 : smooth(shift, i - 0.95, i - 0.05)
    backdrop.style.opacity = reveal
    backdrop.style.visibility = (i < 2 && shift >= i + 0.98) || !reveal ? 'hidden' : 'visible'
    const mirror = i === 1 && !mobile ? -1 : 1
    backdrop.style.transform =
      'translate3d(' +
      (animated ? clamp(rel, -1, 1) * 3.7 : 0) +
      '%,0,0) scaleX(' +
      mirror +
      ') scale(' +
      (animated ? 1.082 + 0.09 * open : 1) +
      ')'
    if (!renderer) {
      const img = images[i]
      img.style.visibility = p.visible ? 'visible' : 'hidden'
      if (i === 2) {
        const exploded = $('#separated')
        img.style.opacity = 1 - p.split
        exploded.style.opacity = p.split
        exploded.style.visibility = p.split ? 'visible' : 'hidden'
        exploded.style.transform =
          'translate3d(calc(-50% + ' +
          (p.x - w / 2) +
          'px),calc(-50% + ' +
          (p.y - cy) +
          'px),0) scale(' +
          (p.size / size) * 1.35 +
          ')'
      }
      img.style.transform =
        'translate3d(calc(-50% + ' +
        (p.x - w / 2) +
        'px),calc(-50% + ' +
        (p.y - cy) +
        'px),0) scale(' +
        p.size / size +
        ')'
    }
    return p
  })
  const focus = poses[selected]
  handle.style.cssText =
    'left:' +
    focus.x +
    'px;top:' +
    focus.y +
    'px;width:' +
    focus.size * 0.86 +
    'px;height:' +
    focus.size * 0.57 +
    'px'
  handle.inert = conceal > 0.78 || q > 4.1
  let hasFilm = false
  if (renderer) {
    try {
      hasFilm = renderer.draw(poses, expose ? shift : 0)
    } catch {
      unavailable()
    }
  }
  ribbon.hidden = !expose || hasFilm
  if (!ribbon.hidden)
    ribbon.style.transform =
      'translate(-50%,-50%) rotate(-9deg) translate(' +
      (0.5 - shift) * w * 2 +
      'px,' +
      (0.5 - shift) * h * 4 +
      'px)'
}
// Optional local verification. No telemetry leaves the page.
const monitor = url.searchParams.has('profile') ? document.createElement('output') : null
let times = [],
  poses = [],
  marks = []
if (monitor) {
  monitor.style.cssText =
    'position:fixed;left:0;bottom:0;background:white;color:black;z-index:50;font:14px monospace'
  monitor.textContent = 'Preparing viewer'
  document.body.append(monitor)
}
function frame(now) {
  if (!w || stopped) return
  const elapsed = prev ? now - prev : 16
  if (animating && elapsed < 400) renderer?.monitor(elapsed)
  prev = now
  q = travel.step(target, now, !animated)
  const dt = clamp(elapsed, 0.1, 48) * 0.001
  spin.step(desired, dt, !animated)
  tilt.step(up, dt, !animated)
  const s = phase(q)

  paint(s)
  animating = q !== target || spin.value !== desired || tilt.value !== up
  if (monitor && renderer) {
    if (animating || times.length) {
      times.push(now)
      poses.push((s.shift + s.open + s.split + q).toFixed(4))
    }
    if (!animating && times.length > 1) {
      const durations = times
        .slice(1)
        .map((t, i) => t - times[i])
        .sort((a, b) => a - b)
      const ms = (f) => Math.round(durations[Math.floor((durations.length - 1) * f)])
      marks.push(
        new Set(poses).size +
          ' poses in ' +
          Math.round(now - times[0]) +
          'ms, median ' +
          ms(0.5) +
          'ms, p95 ' +
          ms(0.95) +
          'ms',
      )
      poses = []
      times = []
    }
    if (!animating) monitor.textContent = marks.slice(-2).join(' | ') || '3D ready'
  }
  if (animating) clock.request()
}
handle.addEventListener('pointerdown', (e) => {
  if (!e.isPrimary || e.button !== 0 || !renderer) return
  handle.setPointerCapture(e.pointerId)
  drag = {
    id: e.pointerId,
    x: e.clientX,
    y: e.clientY,
    a: desired,
    b: up,
    touch: e.pointerType === 'touch',
  }
})
handle.addEventListener('pointermove', (e) => {
  if (!drag || drag.id !== e.pointerId) return
  const dx = e.clientX - drag.x,
    dy = e.clientY - drag.y
  if (drag.touch && Math.abs(dx) < 9 && Math.abs(dy) > Math.abs(dx)) return
  const scale = detail ? Math.min(detail.width, detail.height) : size
  if (detail) markAngle(-1)
  desired = drag.a + (dx * 5.6) / scale
  up = clamp(drag.b + (dy * 3) / scale, -1.65, 1.55)
  $('#reset span').textContent = 'Reset angle'
  clock.request()
})
handle.onlostpointercapture = () => {
  drag = null
}
handle.onkeydown = (e) => {
  if (e.key === 'Home') {
    detail ? angle(0) : home()
    e.preventDefault()
    return
  }
  if (!e.key.startsWith('Arrow')) return
  e.preventDefault()
  if (detail) markAngle(-1)
  desired += e.key === 'ArrowRight' ? 0.25 : e.key === 'ArrowLeft' ? -0.25 : 0
  up = clamp(up + (e.key === 'ArrowUp' ? -0.18 : e.key === 'ArrowDown' ? 0.18 : 0), -1.51, 1.19)
  $('#reset span').textContent = 'Reset angle'
  clock.request()
}
// Trackpad sideways gestures and horizontal swipes move the same timeline.
// Never intercept ordinary vertical scrolling or schedule a snap.
stage.addEventListener(
  'wheel',
  (e) => {
    if (e.ctrlKey || Math.abs(e.deltaX) <= Math.abs(e.deltaY) || target > 2.08) return
    e.preventDefault()
    const factor = e.deltaMode === 1 ? 18 : e.deltaMode === 2 ? h : 1
    window.scrollTo({ top: clamp(scrollY + e.deltaX * factor, 0, 2 * h), behavior: 'instant' })
  },
  { passive: false },
)
let touch
stage.addEventListener(
  'touchstart',
  (e) => {
    touch = null
    if (e.touches.length !== 1 || target > 2.12 || e.target.closest('button,#handle')) return
    const p = e.touches[0]
    touch = { x: p.clientX, y: p.clientY, start: scrollY }
  },
  { passive: true },
)
stage.addEventListener(
  'touchmove',
  (e) => {
    if (!touch || e.touches.length !== 1) return
    const p = e.touches[0],
      dx = touch.x - p.clientX
    if (!touch.side && Math.abs(touch.y - p.clientY) > Math.abs(dx)) {
      touch = null
      return
    }
    if (Math.abs(dx) < 5 && !touch.side) return
    touch.side = true
    if (e.cancelable) e.preventDefault()
    window.scrollTo({ top: clamp(touch.start + (dx * h) / (w * 0.65), 0, 2 * h), behavior: 'instant' })
  },
  { passive: false },
)
window.addEventListener('scroll', position, { passive: true })
window.addEventListener('resize', resize)
document.addEventListener('visibilitychange', () => (document.hidden ? clock.stop() : clock.request()))
window.addEventListener('pagehide', (e) => {
  stopped = true
  clock.stop()
  if (!e.persisted) renderer?.dispose()
})
window.addEventListener('pageshow', (e) => {
  if (e.persisted) {
    stopped = false
    position()
    clock.request()
  }
})
syncMotion()
resize()
q = travel.set(target)
paint(phase(q))
store({ menu, mount, angle, view, returnTo })
document.fonts.ready.then(() => {
  prepared = false
  resize()
})
function unavailable() {
  renderer?.dispose()
  renderer = null
  stage.classList.remove('ready')
  $('#reset').hidden = $('#rebuild').hidden = true
  handle.hidden = true
  clock.request()
}
import('../viewer/viewer.js')
  .then(async (mod) => {
    const order = [active, ...[0, 1, 2].filter((j) => j !== active)]
    renderer = await mod.start($('#scene'), order, unavailable)
    renderer.resize(detail?.width || w, detail?.height || h)
    paint(phase(q))
    if (renderer) stage.classList.add('ready')
    clock.request()
  })
  .catch(unavailable)
