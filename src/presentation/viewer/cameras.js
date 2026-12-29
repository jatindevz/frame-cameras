import * as T from '../../../public/lib/three.js'
import { RoundedBoxGeometry } from '../../../public/lib/rounded.js'
import { vertexShader, fragmentShader } from './light.js'

const pi = Math.PI,
  tau = 2 * pi
const ink = 0x131416,
  obsidian = 0x08090a,
  coal = 0x252629,
  chrome = 0xf0eee8,
  aluminum = 0xd8d7d2,
  tangerine = 0xff4815,
  milk = 0xfff8e9,
  sun = 0xffc340
const alloy = 1,
  hide = 2,
  satin = 3,
  glass = 4,
  decal = 5,
  rib = 6,
  windowGlass = 7,
  flash = 8,
  turn = 9
export const models = [
  {
    name: 'Frame 01',
    type: 'Analog',
    x: 0.32,
    y: -0.22,
    width: 5.85,
    pitch: 0.36,
    yaw: -0.445,
    roll: 0.221,
    reach: 2.08,
  },
  {
    name: 'Frame 02',
    type: 'Instant',
    x: 0.12,
    y: -0.13,
    width: 4.56,
    pitch: 0.19,
    yaw: 0.3,
    roll: -0.115,
    reach: 2.09,
  },
  {
    name: 'Frame 03',
    type: 'Digital',
    x: 0.31,
    y: -0.1,
    width: 5.84,
    pitch: 0.23,
    yaw: -0.53,
    roll: 0.142,
    reach: 3.36,
  },
]
export function lettering(canvas, id) {
  const ctx = canvas.getContext('2d')
  canvas.width = canvas.height = 2048
  const tags = {}
  function patch(name, x, y, w, h, paint) {
    ctx.save()
    ctx.translate(x + w / 2, y + h / 2)
    ctx.fillStyle = ctx.strokeStyle = '#ffffff'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    paint(w, h)
    ctx.restore()
    tags[name] = [x / 2048, 1 - (y + h) / 2048, w / 2048, h / 2048]
  }
  function line(tag, y, label, size, weight = 750, font = 'Inter') {
    patch(tag, 1024, y, 1024, 200, () => {
      ctx.font = weight + ' ' + size + 'px ' + font + ',sans-serif'
      ctx.fillText(label, 0, 6, 985)
    })
  }
  line('brand', 0, 'F R A M E', 177, 700)
  line('number', 200, 'F – 0' + (id + 1), 173, 650)
  line('type', 400, ['RANGEFINDER', 'INSTANT', 'FULL FRAME'][id], 126)
  line('serial', 600, 'NO. 22310' + (id + 1), 125, 600)
  line('iso', 800, 'ISO   100   200   400   800', 84)
  line('back', 1000, 'FRAME    /    ' + models[id].type.toUpperCase(), 97)
  line('focus', 1200, '0.5    0.7    1    1.5    3    5    ∞', 70, 550)
  line('speed', 1400, '22   16   11    8   5.6   4   2.8    2', 67, 580)
  line('exp', 1600, 'M      A      S      P', 111)
  line('film', 1800, '36    EXP.', 155)
  function arc(text, r, from, to, size, inv = false) {
    ctx.font = '650 ' + size + 'px Inter,sans-serif'
    Array.from(text).forEach((c, i) => {
      ctx.save()
      ctx.rotate(from + ((to - from) * i) / (text.length - 1))
      ctx.translate(0, -r)
      if (inv) ctx.rotate(pi)
      ctx.fillText(c, 0, 0)
      ctx.restore()
    })
  }
  patch('ring', 0, 0, 1024, 1024, () => {
    arc(
      ['F R A M E   •   O P T I C S', 'F R A M E   •   I N S T A N T', 'F R A M E   •   O P T I C S'][
        id
      ],
      450,
      -1.02,
      1.02,
      52,
    )
    arc(
      [
        '1 : 2    /    3 5 m m     A S P H .',
        '6 0 m m    /    F 1 2 . 7',
        '1 : 2 . 8    /    2 4 – 7 0 m m',
      ][id],
      446,
      pi + 1.29,
      pi - 1.29,
      48,
      true,
    )
    for (const sign of [-1, 1]) {
      ctx.beginPath()
      ctx.arc(sign * 448, 0, 12, 0, tau)
      ctx.fill()
    }
  })
  patch('dial', 0, 1024, 1024, 1024, () => {
    for (let j = 0; j < 60; j++) {
      ctx.save()
      ctx.rotate((tau * j) / 60)
      ctx.fillRect(-4, -498, 8, j % 5 ? 17 : 42)
      if (j % 5 === 0) {
        ctx.font = '680 78px Inter,sans-serif'
        ctx.fillText(
          ['B', '1', '2', '4', '8', '15', '30', '60', '125', '250', '500', 'A'][j / 5],
          0,
          -380,
        )
      }
      ctx.restore()
    }
  })
  const atlas = new T.CanvasTexture(canvas)
  atlas.anisotropy = 4
  return { tags, atlas }
}

export function construct(id, canvas) {
  const info = models[id],
    mx = info.x,
    my = info.y
  const { tags, atlas } = lettering(canvas, id)
  const parts = []
  const blocks = Array.from({ length: 4 }, () => ({
    position: [],
    normal: [],
    uv: [],
    finish: [],
    detail: [],
    index: [],
  }))
  let part = 0
  function add(g, color, style, x, y, z, angle = null, shade = 1, repeat = 80, tag = null) {
    const data = blocks[part],
      P = g.attributes.position,
      N = g.attributes.normal,
      U = g.attributes.uv
    const start = data.position.length / 3,
      v = new T.Vector3(),
      q = angle ? new T.Quaternion().setFromEuler(new T.Euler(...angle)) : null
    const red = (color >> 16) / 255,
      green = ((color >> 8) & 255) / 255,
      blue = (color & 255) / 255
    const [u, vv, sw, sh] = tag ? tags[tag] : [0, 0, 1, 1]
    for (let j = 0; j < P.count; j++) {
      v.fromBufferAttribute(P, j)
      if (q) v.applyQuaternion(q)
      data.position.push(v.x + x, v.y + y, v.z + z)
      v.fromBufferAttribute(N, j)
      if (q) v.applyQuaternion(q)
      data.normal.push(v.x, v.y, v.z)
      data.uv.push(u + sw * U.getX(j), vv + sh * U.getY(j))
      data.finish.push(red, green, blue, style)
      data.detail.push(shade, repeat)
    }
    if (g.index) for (const i of g.index.array) data.index.push(start + i)
    else for (let i = 0; i < P.count; i++) data.index.push(start + i)
    g.dispose()
  }
  function block(color, k, x, y, z, w, h, d, r = 0, angle = null, shade = 1) {
    add(
      r
        ? new RoundedBoxGeometry(w, h, d, r > 0.14 ? 4 : r > 0.05 ? 2 : 1, r)
        : new T.BoxGeometry(w, h, d),
      color,
      k,
      x,
      y,
      z,
      angle,
      shade,
    )
  }
  function cyl(color, k, x, y, z, r, len, axis = 'z', teeth = 96, shade = 1) {
    const n = r > 0.6 ? 96 : r > 0.2 ? 56 : 24
    const a = axis === 'z' ? [pi / 2, 0, 0] : axis === 'x' ? [0, 0, pi / 2] : null
    add(new T.CylinderGeometry(r, r, len, n, 1), color, k, x, y, z, a, shade, teeth)
  }
  function disk(color, k, x, y, z, r, rot = null) {
    add(new T.CircleGeometry(r, r > 0.4 ? 96 : 36), color, k, x, y, z, rot)
  }
  function rim(color, k, x, y, z, r, tube) {
    add(new T.TorusGeometry(r, tube, 8, r > 0.5 ? 96 : 40), color, k, x, y, z)
  }
  function mark(name, color, x, y, z, w, h, angle = null) {
    add(new T.PlaneGeometry(w, h), color, decal, x, y, z, angle, 1, 1, name)
  }
  function screw(x, y, z, r = 0.055, back = false) {
    const d = back ? -1 : 1
    cyl(0x454548, alloy, x, y, z, r, 0.012)
    block(ink, 0, x, y, z + d * 0.007, r * 1.45, r * 0.27, 0.003, 0, [0, 0, x + y])
  }
  const top = [-pi / 2, 0, 0],
    back = [0, pi, 0]
  function dial(x, y, z, r, h, c, scale = false) {
    cyl(ink, satin, x, y + 0.022, z, r + 0.012, 0.064, 'y')
    cyl(c, c === coal ? rib : turn, x, y + h / 2 + 0.048, z, r, h, 'y', r > 0.32 ? 80 : 54)
    cyl(c, c === coal ? satin : alloy, x, y + h + 0.049, z, r * 0.96, 0.021, 'y')
    cyl(scale ? ink : c, scale ? satin : alloy, x, y + h + 0.067, z, r * 0.875, 0.018, 'y')
    if (scale) mark('dial', milk, x, y + h + 0.079, z, r * 1.7, r * 1.7, top)
    cyl(c, alloy, x, y + h + 0.085, z, r * 0.29, 0.033, 'y')
    block(ink, 0, x, y + h + 0.103, z, r * 0.45, 0.004, 0.02)
  }
  function flashUnit(x, y, z, w, h) {
    block(coal, satin, x, y, z, w, h, 0.08, 0.04)
    block(0xfaf3cf, flash, x, y, z + 0.04, w - 0.1, h - 0.095, 0.025, 0.012)
    block(milk, flash, x, y, z + 0.058, w * 0.8, h * 0.35, 0.01)
  }
  function finder(x, y, z, w, h, reverse = false) {
    const d = reverse ? -1 : 1
    block(ink, satin, x, y, z, w, h, 0.124, 0.062)
    block(0x494c4e, alloy, x, y, z + d * 0.061, w - 0.066, h - 0.066, 0.029, 0.014)
    block(0x111923, windowGlass, x, y, z + d * 0.081, w - 0.105, h - 0.113, 0.035, 0.016)
    block(0x101921, windowGlass, x - 0.028, y + 0.018, z + d * 0.102, w * 0.63, h * 0.54, 0.014, 0.007)
  }
  function shoe(y, z) {
    block(ink, satin, 0, y + 0.036, z, 0.79, 0.072, 0.67, 0.032)
    for (let j of [-1, 1]) block(aluminum, alloy, j * 0.325, y + 0.09, z, 0.138, 0.098, 0.66, 0.024)
    for (let j = -1; j <= 1; j++) cyl(0xe0b262, alloy, j * 0.106, y + 0.085, z, 0.038, 0.03, 'y')
  }
  function lugs(w, y) {
    for (const j of [-1, 1]) {
      cyl(chrome, alloy, j * w, y, 0, 0.115, 0.15, 'x')
      cyl(coal, satin, j * (w + 0.09), y, 0, 0.141, 0.051, 'x')
      rim(aluminum, alloy, j * (w + 0.165), y - 0.066, 0, 0.138, 0.03)
    }
  }
  if (id === 0) {
    // Rolled silver end caps, a textured vulcanite wrap and rangefinder windows.
    block(ink, 0, 0, -0.05, 0, 5.45, 2.98, 1.51, 0.29)
    block(coal, hide, 0, -0.38, 0, 5.51, 2.18, 1.58, 0.23)
    block(0x353538, hide, 0, -0.37, 0.205, 5.36, 2.103, 1.2, 0.12)
    block(0x393937, alloy, 0, -1.419, 0, 5.49, 0.055, 1.56, 0.027)
    block(chrome, alloy, 0, -1.518, 0, 5.51, 0.202, 1.582, 0.09)
    block(ink, satin, 0, 0.66, 0, 5.44, 0.1, 1.56, 0.04)
    block(chrome, alloy, 0, 1.045, 0, 5.51, 0.801, 1.59, 0.14)
    block(aluminum, alloy, -0.6, 1.49, -0.035, 4.16, 0.143, 1.422, 0.065)
    block(0x535453, satin, 0, 0.689, 0.796, 5.19, 0.019, 0.018)
    mark('brand', 0x131313, -1.915, 1.095, 0.799, 1.105, 0.257)
    mark('number', ink, -2.1, 0.837, 0.8, 0.65, 0.12)
    finder(1.989, 1.075, 0.79, 1.035, 0.56)
    finder(0.865, 1.076, 0.79, 0.402, 0.433)
    block(0xb5b6b0, alloy, 0.12, 1.075, 0.801, 0.716, 0.466, 0.034, 0.016)
    block(0xe2e0d6, flash, 0.12, 1.075, 0.824, 0.667, 0.413, 0.014)
    cyl(0xb6b7b1, alloy, -0.84, 1.063, 0.814, 0.202, 0.061)
    cyl(tangerine, 0, -0.84, 1.063, 0.852, 0.173, 0.034)
    mark('brand', milk, -0.84, 1.063, 0.871, 0.296, 0.078)
    dial(-0.88, 1.543, -0.025, 0.425, 0.268, coal, true)
    dial(-2.12, 1.54, 0.049, 0.437, 0.148, chrome)
    cyl(ink, satin, -2.119, 1.75, 0.05, 0.258, 0.055, 'y')
    cyl(tangerine, 0, -2.119, 1.816, 0.05, 0.186, 0.107, 'y')
    block(0x18191b, satin, -1.744, 1.671, -0.325, 1.075, 0.095, 0.189, 0.045, [0, -0.28, 0])
    dial(2.098, 1.438, -0.043, 0.454, 0.259, aluminum)
    block(0x303032, satin, 2.1, 1.779, -0.044, 0.675, 0.039, 0.2, 0.018)
    shoe(1.56, 0)
    lugs(2.742, 0.48)
    for (let j of [-1, 1]) screw(j * 2.46, -1.51, 0.796, 0.038)
    cyl(0x131418, satin, -1.45, 0.017, 0.858, 0.175, 0.109)
    cyl(chrome, alloy, -1.45, 0.017, 0.932, 0.134, 0.072)
    block(chrome, alloy, -1.523, -0.217, 0.944, 0.105, 0.473, 0.095, 0.04, [0, 0, -0.298])
    block(ink, 0, -1.54, -0.36, 0.994, 0.056, 0.165, 0.015, 0, [0, 0, -0.298])
    block(ink, satin, 0, -0.37, -0.79, 4.635, 1.863, 0.06, 0.03)
    block(coal, hide, 0, -0.37, -0.828, 4.516, 1.76, 0.032, 0.016)
    finder(1.904, 1.08, -0.84, 1.183, 0.63, true)
    cyl(ink, rib, 0, -0.335, -0.88, 0.57, 0.102)
    mark('dial', milk, 0, -0.335, -0.939, 1.04, 1.04, back)
    cyl(chrome, alloy, 0, -0.335, -0.976, 0.292, 0.095)
    mark('iso', coal, -1.35, 1.065, -0.798, 1.86, 0.24, back)
    mark('serial', ink, 1.55, -1.52, -0.8, 1.23, 0.13, back)
  } else if (id === 1) {
    // A deep injection-moulded shell and a recessed film gate.
    block(0xe2a12c, satin, 0, 0, -0.18, 4.49, 3.96, 1.88, 0.482)
    block(0x412f21, satin, 0, -0.01, -0.045, 4.48, 3.915, 1.186, 0.35)
    block(sun, 0, 0, 0.01, 0.409, 4.545, 3.96, 1.425, 0.427)
    block(0xffdb73, 0, 0, 0.025, 0.939, 4.113, 3.606, 0.428, 0.211)
    block(0xffdf8a, 0, -1.76, -0.091, 1.126, 0.531, 2.65, 0.344, 0.159)
    flashUnit(-1.077, 1.282, 1.152, 1.213, 0.632)
    finder(1.382, 1.245, 1.161, 0.783, 0.77)
    mark('brand', ink, 0.248, 1.31, 1.162, 1.16, 0.295)
    mark('number', ink, 0.235, 1.074, 1.163, 0.65, 0.14)
    cyl(0x752f19, satin, -1.74, 0.369, 1.296, 0.257, 0.121)
    cyl(tangerine, 0, -1.74, 0.369, 1.384, 0.213, 0.137)
    for (let j = 0; j < 6; j++) cyl(ink, 0, 1.71, 0.385 - 0.093 * j, 1.149, 0.025, 0.033)
    block(0xc28a35, 0, 0, -1.491, 1.131, 3.46, 0.269, 0.102, 0.05)
    block(ink, satin, 0, -1.499, 1.189, 3.327, 0.111, 0.062, 0.03)
    for (let j = 0; j < 4; j++)
      block(
        [0xe54421, 0xff9219, 0xfbcd45, 0x289d87][j],
        0,
        -0.028 + j * 0.084,
        0.752,
        1.159,
        0.084,
        0.39,
        0.008,
      )
    block(0xf6ba47, 0, 0, -0.26, -1.122, 3.9, 2.91, 0.117, 0.057)
    finder(1.335, 1.34, -1.09, 0.727, 0.602, true)
    block(ink, satin, 0, 0.04, -1.201, 0.783, 0.423, 0.075, 0.03)
    mark('film', milk, 0, 0.036, -1.245, 0.681, 0.232, back)
    mark('brand', ink, -0.89, 1.31, -1.12, 1.434, 0.4, back)
  } else {
    // A magnesium mirrorless body with a raised EVF, palm grip and command wheels.
    block(ink, satin, 0, -0.143, -0.06, 5.375, 3.092, 1.81, 0.264)
    block(coal, hide, 0, -0.316, 0.02, 5.354, 2.319, 1.772, 0.256)
    block(0x28292c, satin, 0, 1.052, -0.01, 5.44, 0.714, 1.867, 0.214)
    block(0x202124, hide, -2.074, -0.128, 0.54, 1.34, 3.152, 2.581, 0.49)
    block(0x202124, satin, -2.047, 1.047, 1.145, 1.34, 0.546, 1.483, 0.241, [-0.286, 0, 0])
    block(0x28292b, satin, 0.285, 1.404, -0.145, 1.741, 1.07, 2.318, 0.241)
    for (let j of [-1, 1])
      block(coal, satin, 0.282 + j * 0.822, 1.392, -0.06, 0.479, 1, 1.707, 0.12, [0, 0, j * 0.54])
    mark('brand', milk, 0.29, 1.544, 1.034, 1.386, 0.33)
    mark('number', milk, 2.05, 1.135, 0.931, 0.688, 0.26)
    shoe(1.941, -0.145)
    dial(-1.765, 1.402, -0.316, 0.576, 0.233, coal, true)
    dial(2.052, 1.396, -0.081, 0.411, 0.218, coal, true)
    dial(-2.102, 1.27, 1.162, 0.347, 0.116, coal)
    cyl(tangerine, 0, -2.102, 1.506, 1.162, 0.208, 0.063, 'y')
    lugs(2.68, 0.846)
    block(ink, satin, 0.482, -0.28, -1.01, 3.79, 2.442, 0.177, 0.082)
    block(0x111720, windowGlass, 0.484, -0.28, -1.109, 3.571, 2.204, 0.05, 0.022)
    mark('brand', milk, 0.477, -0.28, -1.14, 1.248, 0.401, back)
    finder(0.25, 1.402, -1.317, 1.393, 0.875, true)
    cyl(0x313235, rib, -2.016, -0.414, -1, 0.46, 0.204)
    mark('dial', milk, -2.016, -0.414, -1.11, 0.869, 0.869, back)
    for (let j = 0; j < 3; j++) cyl(coal, satin, -2.37 + j * 0.366, 0.573, -1.012, 0.13, 0.173)
  }
  const instant = id === 1,
    pro = id === 2
  const start = instant ? 1.151 : pro ? 0.909 : 0.807,
    depth = info.reach - start
  const size = instant ? 1.095 : pro ? 1.385 : 1.193
  function barrel(a, b, r, c, k = 3, nt = 124, shade = 1) {
    const z = start + ((a + b) * depth) / 2
    if (!pro || !part) {
      cyl(c, k, mx, my, z, r * size, (b - a) * depth, 'z', nt, shade)
      return
    }
    // An open metal tube, with an inner wall and machined flanges at each end.
    const inner = size * (part === 1 ? 0.62 : part === 2 ? 0.67 : 0.64)
    add(
      new T.CylinderGeometry(r * size, r * size, (b - a) * depth, 96, 1, true),
      c,
      k,
      mx,
      my,
      z,
      [pi / 2, 0, 0],
      shade,
      nt,
    )
    add(
      new T.CylinderGeometry(inner, inner, (b - a) * depth, 64, 1, true).scale(-1, 1, 1),
      ink,
      satin,
      mx,
      my,
      z,
      [pi / 2, 0, 0],
      0.66,
    )
    for (const end of [a, b])
      add(
        new T.RingGeometry(inner, r * size, 96),
        c,
        k === rib ? satin : k,
        mx,
        my,
        start + end * depth,
        end === a ? [pi, 0, 0] : null,
        shade,
      )
  }
  barrel(-0.032, 0.047, 1.04, ink)
  barrel(0.04, 0.089, 1.025, instant ? milk : pro ? tangerine : chrome, instant ? 0 : alloy)
  disk(0x121721, windowGlass, mx, my, start + 0.092 * depth, 0.8)
  part = 1
  barrel(0.09, 0.16, 0.984, instant ? milk : coal)
  barrel(0.16, 0.19, 0.976, instant ? 0xdbae71 : chrome, alloy)
  barrel(0.185, 0.325, 0.944, instant ? milk : ink)
  barrel(0.212, 0.296, 0.952, instant ? milk : coal, instant ? 0 : rib, 126)
  part = 2
  barrel(0.325, 0.367, 0.962, instant ? milk : 0x0f0f10)
  barrel(0.366, 0.476, 0.961, instant ? milk : coal)
  barrel(0.47, 0.493, 0.974, instant ? sun : pro ? tangerine : chrome, pro ? 0 : alloy)
  barrel(0.49, 0.524, 0.973, instant ? milk : ink)
  barrel(0.518, 0.779, 1, instant ? milk : 0x333335, rib, pro ? 152 : 115)
  barrel(0.772, 0.81, 0.987, instant ? milk : ink)
  for (let j = -13; j <= 13; j++) {
    const a = j * 0.093
    block(
      j === 0 ? tangerine : instant ? ink : milk,
      0,
      mx + Math.sin(a) * size * 0.961,
      my + Math.cos(a) * size * 0.961,
      start + 0.419 * depth,
      0.011,
      0.018,
      depth * (j % 3 ? 0.028 : 0.068),
      0,
      [0, 0, -a],
    )
  }
  if (pro) {
    rim(coal, satin, mx, my, start + 0.325 * depth + 0.008, size * 0.62, 0.033)
    rim(0x595959, satin, mx, my, start + 0.809 * depth, size * 0.762, 0.016)
    for (let j = 0; j < 8; j++) {
      part = 2
      const a = (j * pi) / 4
      add(
        new T.RingGeometry(0.52, 0.948, 16, 1, a, 0.78),
        j % 2 ? 0x434347 : 0x353538,
        satin,
        mx,
        my,
        start + 0.56 * depth,
      )
      const x = mx + Math.cos(a) * 1.057,
        y = my + Math.sin(a) * 1.057
      part = 1
      cyl(0xe2bc73, alloy, x, y, start + 0.326 * depth, 0.05, 0.019)
    }
    part = 0
    disk(ink, satin, mx, my, start + 0.094 * depth, 1.26)
    block(chrome, alloy, mx, my, start + 0.109 * depth, 1.66, 1.12, 0.04, 0.018)
    block(0x234c56, windowGlass, mx, my, start + 0.122 * depth, 1.53, 1.02, 0.032, 0.015)
  }
  part = 3
  barrel(0.81, 0.84, 0.962, instant ? milk : coal)
  barrel(0.84, 0.859, 0.948, instant ? sun : obsidian)
  barrel(0.856, 0.94, 0.955, instant ? milk : coal)
  barrel(0.94, 0.974, 0.948, instant ? milk : ink)
  barrel(0.974, 0.994, 0.938, instant ? milk : 0x313235)
  const front = info.reach
  rim(instant ? chrome : 0x454648, satin, mx, my, front, size * 0.918, 0.021)
  disk(instant ? milk : 0x1e1f21, satin, mx, my, front, size * 0.908)
  mark('ring', instant ? ink : 0xedece5, mx, my, front + 0.006, size * 1.809, size * 1.809)
  for (let j = 0; j < 5; j++)
    rim(
      j % 2 ? 0x393a3b : 0x101010,
      satin,
      mx,
      my,
      front + 0.004,
      size * (0.681 - j * 0.022),
      size * 0.011,
    )
  const r = size * (instant ? 0.428 : pro ? 0.592 : 0.541)
  cyl(ink, 0, mx, my, front + 0.008, 0.594 * size, 0.012)
  disk(0x111111, glass, mx, my, front + 0.018, r)
  rim(0x252626, satin, mx, my, front + 0.018, r, 0.022)
  for (let j = 0; j < 4; j++) {
    const geo = new T.BufferGeometry(),
      data = blocks[j]
    for (const [name, dimension] of Object.entries({
      position: 3,
      normal: 3,
      uv: 2,
      finish: 4,
      detail: 2,
    }))
      geo.setAttribute(name, new T.Float32BufferAttribute(data[name], dimension))
    geo.setIndex(data.index)
    parts.push(geo)
  }
  return assemble(id, atlas, parts)
}

export function assemble(id, atlas, geometry) {
  const info = models[id],
    root = new T.Group()
  const parts = geometry.map((geo, j) => {
    const ambience = [
      [1, 0.102, 0.042],
      [1, 0.49, 0.14],
      [0.2, 0.39, 1],
    ][id]
    const uniforms = {
      gel: { value: new T.Vector3(...ambience) },
      atlas: { value: atlas },
      mount: { value: new T.Vector2(info.x, info.y) },
      mode: { value: j },
      separation: { value: 0 },
    }
    const mesh = new T.Mesh(geo, new T.ShaderMaterial({ vertexShader, fragmentShader, uniforms }))
    root.add(mesh)
    return mesh
  })
  return {
    root,
    parts,
    atlas,
    info,
    split(v) {
      parts.forEach((mesh, i) => {
        mesh.position.z = (i - 1.52) * v * 1.35
        mesh.material.uniforms.separation.value = v
      })
    },
    dispose() {
      for (const mesh of parts) {
        mesh.material.dispose()
        mesh.geometry.dispose()
      }
      atlas.dispose()
      atlas.image.close?.()
    },
  }
}
