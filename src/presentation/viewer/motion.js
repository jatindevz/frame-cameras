export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x))
export const mix = (a, b, t) => a + (b - a) * t
export function smooth(x, a = 0, b = 1) {
  const t = clamp((x - a) / (b - a))
  return t * t * (3 - 2 * t)
}
// Critically damp explicit actions such as reset, zoom and layer controls.
export function spring(rate, value = 0) {
  let x = value,
    v = 0
  return {
    get value() {
      return x
    },
    set(next) {
      x = next
      v = 0
      return x
    },
    step(goal, seconds, instant = false) {
      if (instant) return this.set(goal)
      const delta = x - goal,
        e = Math.exp(-rate * seconds),
        s = v + rate * delta
      x = goal + (delta + s * seconds) * e
      v = (v - rate * s * seconds) * e
      if (Math.abs(x - goal) < 0.00023 && Math.abs(v) < 0.003) return this.set(goal)
      return x
    },
  }
}

// Smooth motion is on by default. A visitor can pause it on this site.
export function smoothEnabled(choice) {
  return choice !== 'reduced'
}

// A visible embedded browser can throttle animation callbacks even when
// the main thread is free. Race a single deadline against the next paint.
// Whichever wins cancels its partner. Nothing runs when the scene rests.
export function renderClock(draw, host = window) {
  let raf = null,
    timer = null,
    last = 0,
    late = false
  function stop() {
    if (raf !== null) host.cancelAnimationFrame(raf)
    if (timer !== null) host.clearTimeout(timer)
    raf = timer = null
  }
  function run(missed) {
    stop()
    if (host.document.hidden) return
    last = host.performance.now()
    late = missed
    draw(last)
  }
  function request() {
    if (raf !== null || host.document.hidden) return
    const delay = late ? Math.max(1, 16.7 - (host.performance.now() - last)) : 36
    raf = host.requestAnimationFrame(() => run(false))
    timer = host.setTimeout(() => run(true), delay)
  }
  return { request, stop }
}

// Interpolate the actual document position using a monotone cubic. A large
// input gets more time to travel, never a cut. New input replans the single
// current segment without scheduling a scroll or queuing up old animations.
export function scrollTrack() {
  let current = 0,
    goal = 0,
    start = 0,
    velocity = 0,
    slope = 0
  let clock = 0,
    duration = 0,
    previous = null
  function set(value) {
    clock = duration = velocity = slope = 0
    previous = null
    return (current = goal = start = value)
  }
  function step(target, now, instant = false) {
    if (instant) return set(target)
    const elapsed = previous === null ? 16 : now - previous
    // An idle gap or a missed frame must never skip a camera.
    const dt = clamp(elapsed, 0, current === goal ? 16.67 : 38)
    previous = now
    if (target !== goal) {
      const remaining = target - current
      if (Math.abs(remaining) < 1e-6) return set(target)
      const size = Math.abs(remaining)
      const change = Math.min(size, Math.abs(target - goal))
      const distance = Math.max(change, Math.min(0.15, size * 0.35))
      duration = 92 + 1250 * Math.min(1, distance) + 890 * (1 - Math.exp(-Math.max(0, distance - 1)))
      // Preserve velocity on a continuing gesture. A reversal starts from
      // the pose actually on screen, with no kick in the previous direction.
      slope = clamp((velocity * duration) / remaining, 0, 2.3)
      clock = 0
      start = current
      goal = target
    }
    if (current === goal) return current
    clock += dt
    if (clock >= duration) {
      velocity = 0
      return (current = goal)
    }
    const t = clock / duration,
      u = 1 - t
    const fraction = t * t * (3 - 2 * t) + slope * t * u * u
    velocity = ((goal - start) * (6 * t * u + slope * u * (1 - 3 * t))) / duration
    current = mix(start, goal, fraction)
    return current
  }
  return { set, step }
}

// One scroll coordinate owns the entire scene. The short holds make the
// three stops forgiving, without moving the screen to a snap point.
// Blend into uniform lateral motion without applying a second full ease
// on top of the time interpolator. Long moves then keep their middle frames.
function glide(t) {
  const a = 0.14
  const x = clamp((t - 0.047) / 0.906)
  if (x < a) return (x * x) / (2 * a * (1 - a))
  if (x > 1 - a) return 1 - ((1 - x) * (1 - x)) / (2 * a * (1 - a))
  return (x - a / 2) / (1 - a)
}
export function phase(q) {
  const x = clamp(q, 0, 2),
    a = clamp(x, 0, 1),
    b = clamp(x - 1)
  const shift = glide(a) + glide(b)
  const open = smooth(q, 2.12, 2.95)
  const split = smooth(q, 2.58, 3.62) * (1 - smooth(q, 4.01, 4.41))
  const dive = smooth(q, 4, 4.69)
  return { shift, open, split, dive, selected: Math.round(shift), step: Math.round(clamp(q - 3) * 3) }
}
export function pose(i, state, width, height, base, cy, portrait, rotation = 0, pitch = 0) {
  const { shift, open, split } = state,
    rel = i - shift
  // Sweep through the same lit area, curving away from the copy at the left.
  const d = Math.abs(rel)
  const arc = Math.sin((rel * Math.PI) / 2)
  const radius = portrait ? 0.323 : rel < 0 ? 0.226 : 0.184
  const wing = radius + (portrait ? 0.136 : 0.065) * smooth(d, 0.48, 1)
  const x = width * ((portrait ? 0.5 : 0.692) + arc * wing)
  const retreat = 1 - smooth(d, portrait ? 0.04 : 0.17, 1) * 0.999
  const oy = -(portrait ? 0.042 : 0.072) * height * Math.sin(rel * Math.PI)
  const exit = i === 2 ? open : 0
  const size = mix(
    base * retreat,
    portrait ? Math.min(width * 0.774, height * 0.46) : Math.min(width * 0.51, height * 0.82),
    exit,
  )
  const vx = mix(x, width * (portrait ? 0.536 : 0.701), exit)
  const y = mix(cy + oy, height * (portrait ? 0.681 : 0.52), exit)
  return {
    x: vx,
    y,
    size,
    delta: rel,
    turn: rotation + rel * 0.935,
    tilt: pitch,
    inside: exit,
    split: i === 2 ? split : 0,
    visible: d < 0.985,
  }
}

export function studioPose(index, width, height, spin = 0, tilt = 0) {
  const side = Math.min(width * 0.99, (height - 130) * 1.32, height * 1.02)
  // Follow the longer zoom lens as the digital camera pitches forward.
  const lensOffset = index === 2 ? 0.123 * side * Math.sin(tilt) : 0
  return {
    ...pose(index, phase(index), width, height, side, height * 0.5 - 15 - lensOffset, true, spin, tilt),
    studio: true,
  }
}
