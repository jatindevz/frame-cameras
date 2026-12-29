import { smooth, mix, clamp } from './motion.js'

export function moments(shift, q) {
  const first = smooth(shift, 0, 0.27) * (1 - smooth(shift, 0.73, 1))
  const second = smooth(shift, 1.01, 1.26) * (1 - smooth(shift, 1.75, 1.99))
  const develop = clamp(shift - 1)
  const passage = smooth(q, 4.41, 4.89)
  const view = smooth(q, 4.77, 5)
  return { first, second, develop, passage, view }
}

// The print starts at the projected lower lip of the instant camera.
// Align the chassis square to the viewer before beginning the feed.
export function printSetup(w, h, mobile) {
  const width = Math.min(w * (mobile ? 0.86 : 0.48), h * 0.54)
  const y = h * (mobile ? 0.296 : 0.276)
  return { width, y, slot: y + 0.218 * width, filmWidth: 0.434 * width }
}

export function direct(p, i, state, w, h, base, cy, mobile, q, animate) {
  const t = state.shift,
    n = clamp(t - 1)
  if (!animate) {
    if (!mobile && i === 1) p.x = w - p.x
    return p
  }
  if (i === 0) {
    const exit = smooth(t, 0.04, 0.525)
    p.x = mix(w * (mobile ? 0.5 : 0.692), w * 0.25, exit)
    p.y = mix(cy, h * (mobile ? 0.24 : 0.235), exit)
    p.turn -= exit * 1.35
    p.size = base * (1 - exit * 0.997)
    p.visible = t < 0.515
  }
  if (i === 1) {
    if (t < 1) {
      const entry = 1 - smooth(t, 0.425, 0.951)
      p.x = mix(w * (mobile ? 0.5 : 0.313), w * 0.691, entry)
      p.y = mix(cy, h * 0.644, entry)
      p.size = base * (1 - entry * 0.997)
      p.turn += entry * 1.45
      p.visible = t > 0.437
    } else {
      const c = printSetup(w, h, mobile)
      const align = smooth(n, 0, 0.29)
      p.x = mix(w * (mobile ? 0.5 : 0.313), w * 0.5, align)
      p.y = mix(cy, c.y, align)
      p.straight = align
      p.size = mix(base, c.width, align)
      p.delta = 0
      const exit = smooth(n, 0.52, 0.805)
      p.y -= exit * h * 0.6
      p.size *= 1 - 0.38 * exit
      p.visible = n < 0.8
    }
  }
  if (i === 2 && t < 2) {
    const entry = 1 - smooth(n, 0.624, 0.973)
    p.visible = n > 0.638
    p.x = mix(w * (mobile ? 0.5 : 0.692), w * 0.86, entry)
    p.y = mix(cy, h * 0.55, entry)
    p.size = base * (1 - entry * 0.997)
    p.turn += entry * 1.9
  }
  if (i === 2 && q > 4) {
    const face = smooth(q, 4.03, 4.47)
    p.straight = face
    const push = smooth(q, 4.35, 4.87)
    const extra = mix(base, Math.max(w, h) * 3.6, push)
    p.size = mix(p.size, extra, face)
    // The optical center is off-axis. Hold it at the vanishing point.
    p.x = mix(p.x, w * 0.5 - 0.0946 * extra, face)
    p.y = mix(p.y, h * 0.5 + 0.0184 * extra, face)
    p.visible = q < 4.883
  }
  return p
}
