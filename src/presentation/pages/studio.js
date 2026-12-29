import { projects } from '../../domain/catalog.js'
import { read, write } from '../../infrastructure/storage.js'
import { $, all, art } from '../components/ui.js'
export function shutter() {
  const audio = $('#audio')
  let ctx,
    on = false
  function sound(kind) {
    if (!on || !ctx) return
    const t = ctx.currentTime
    for (const [delay, duration, hz, gain] of kind === 'tick'
      ? [[0, 0.028, 1400, 0.15]]
      : [
          [0, 0.032, 3000, 0.45],
          [0.038, 0.045, 830, 0.47],
          [0.109, 0.043, 1690, 0.28],
        ]) {
      const b = ctx.createBuffer(1, Math.round(duration * ctx.sampleRate), ctx.sampleRate),
        out = b.getChannelData(0)
      for (let i = 0; i < out.length; i++)
        out[i] = (Math.random() * 2 - 1) * Math.exp((-6 * i) / out.length) * gain
      const filter = ctx.createBiquadFilter(),
        source = ctx.createBufferSource()
      filter.type = 'bandpass'
      filter.frequency.value = hz
      source.buffer = b
      source.connect(filter)
      filter.connect(ctx.destination)
      source.start(t + delay)
    }
  }
  audio.onclick = () => {
    try {
      ctx ??= new AudioContext()
      ctx.resume()
      on = !on
      audio.setAttribute('aria-pressed', String(on))
      audio.title = on ? 'Turn shutter sound off' : 'Turn shutter sound on'
      audio.querySelector('span').textContent = on ? 'Sound on' : 'Sound off'
      sound('shutter')
    } catch {
      audio.hidden = true
    }
  }

  return sound
}
const looks = ['Natural', 'Warm', 'Mono']
const grades = ['none', 'sepia(.25) saturate(1.32) contrast(1.06)', 'grayscale(1) contrast(1.16)']
export function storedShots(raw = read('shots', [])) {
  if (!Array.isArray(raw)) return []
  return raw
    .filter(
      (s) =>
        s &&
        Number.isInteger(s.id) &&
        [0, 1, 2].includes(s.index) &&
        [24, 35, 50].includes(s.focal) &&
        [0, 1, 2].includes(s.mode) &&
        Number.isFinite(s.x) &&
        Number.isFinite(s.y) &&
        Math.max(Math.abs(s.x), Math.abs(s.y)) <= ((1.22 * s.focal) / 24 - 1) / 2,
    )
    .slice(0, 60)
}
export function photograph(s) {
  const scale = (1.22 * s.focal) / 24
  return `<img src="${art(projects[s.index].slug)}" alt="${projects[s.index].alt}" style="transform:translate(${100 * s.x}%,${100 * s.y}%) scale(${scale});filter:${grades[s.mode]}">`
}
export const label = (s) => projects[s.index].name + ' · ' + s.focal + ' mm · ' + looks[s.mode]
export function viewfinder(sound, notice) {
  // Preserve the embedded original while the viewfinder switches locations.
  art('riviera')
  const image = $('#coast'),
    pan = $('#pan'),
    photo = $('#print'),
    canvas = photo.querySelector('canvas')
  const lenses = all('[data-lens]'),
    shoot = $('#shoot'),
    save = $('#keep'),
    download = $('#print a')
  let x = 0,
    y = 0,
    focal = 24,
    mag = 1.22,
    drag = null,
    index = 0,
    mode = 0,
    current
  const bound = (n) => Math.min((mag - 1) / 2, Math.max((1 - mag) / 2, n))
  function draw() {
    x = bound(x)
    y = bound(y)
    image.style.transform = 'translate3d(' + x * 100 + '%,' + y * 100 + '%,0) scale(' + mag + ')'
    image.style.filter = grades[mode]
    $('#length').textContent = focal + ' mm'
    $('#look').textContent = looks[mode]
    $('#look').setAttribute(
      'aria-label',
      'Film look, ' + looks[mode] + '. Change to ' + looks[(mode + 1) % 3],
    )
    lenses.forEach((b) => b.setAttribute('aria-pressed', String(+b.dataset.lens === focal)))
  }
  function scene(next) {
    index = (next + projects.length) % projects.length
    const s = projects[index]
    x = y = mode = 0
    focal = 24
    mag = 1.22
    image.src = art(s.slug)
    image.alt = s.alt
    $('.portal>div').style.backgroundImage = 'url("' + image.src + '")'
    $('#finder-title').innerHTML = s.title
    $('#destination').textContent = '0' + (index + 1) + ' / 03'
    draw()
  }
  $('#location-prev').onclick = () => scene(index - 1)
  $('#location-next').onclick = () => scene(index + 1)
  $('#look').onclick = () => {
    mode = (mode + 1) % 3
    draw()
  }
  lenses.forEach(
    (button) =>
      (button.onclick = () => {
        focal = +button.dataset.lens
        const factor = (1.22 * focal) / 24
        x *= factor / mag
        y *= factor / mag
        mag = factor
        lenses.forEach((b) => b.setAttribute('aria-pressed', String(b === button)))
        draw()
      }),
  )
  pan.onpointerdown = (e) => {
    if (!e.isPrimary) return
    drag = { x, y, a: e.clientX, b: e.clientY }
    pan.setPointerCapture(e.pointerId)
  }
  pan.onlostpointercapture = () => (drag = null)
  pan.onpointermove = (e) => {
    if (!drag) return
    x = drag.x + (e.clientX - drag.a) / pan.clientWidth
    y = drag.y + (e.clientY - drag.b) / pan.clientHeight
    draw()
  }
  pan.onkeydown = (e) => {
    if (e.key === 'Enter') {
      shoot.click()
      return
    }
    if (!e.key.startsWith('Arrow')) return
    e.preventDefault()
    x += e.key === 'ArrowLeft' ? 0.035 : e.key === 'ArrowRight' ? -0.035 : 0
    y += e.key === 'ArrowUp' ? 0.035 : e.key === 'ArrowDown' ? -0.035 : 0
    draw()
  }

  async function print(shot, existing = false) {
    const img = new Image()
    img.src = art(projects[shot.index].slug)
    try {
      await img.decode()
    } catch {
      notice('Could not load this scene. Try again.')
      return
    }
    const w = img.naturalWidth,
      h = img.naturalHeight,
      m = (1.22 * shot.focal) / 24
    const ctx = canvas.getContext('2d')
    ctx.filter = grades[shot.mode]
    ctx.drawImage(
      img,
      w * (0.5 - (0.5 + shot.x) / m),
      h * (0.5 - (0.5 + shot.y) / m),
      w / m,
      h / m,
      0,
      0,
      1500,
      1000,
    )
    if (!existing) sound('shutter')
    current = shot
    $('#print .mono').textContent = label(shot)
    download.download = 'FRAME-' + projects[shot.index].slug + '-' + shot.focal + 'mm.jpg'
    download.href = canvas.toDataURL('image/jpeg', 0.94)
    save.hidden = existing
    save.disabled = false
    save.textContent = 'Keep in roll'
    $('#retake').textContent = existing ? 'Back to roll' : 'Retake'
    photo.showModal()
  }
  shoot.onclick = () => print({ index, x, y, focal, mode, id: Date.now() })
  save.onclick = () => {
    const saved = storedShots()
    if (saved.length >= 60) {
      save.textContent = 'Roll full (60)'
      return
    }
    if (write('shots', [current, ...saved])) {
      save.textContent = 'Saved to roll'
      save.disabled = true
    } else save.textContent = 'Storage unavailable'
  }
  photo.querySelector('.close').onclick = $('#retake').onclick = () => photo.close()
  draw()
  return { scene, print }
}
