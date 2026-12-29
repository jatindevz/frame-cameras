import { entries } from '../domain/catalog.js'

export function loadBag(data, legacy) {
  const cart = {}
  for (const e of entries) {
    const n = data?.[e.sku] ?? (data == null && !e.kit ? legacy?.[e.i] : 0)
    if (Number.isInteger(n) && n > 0) cart[e.sku] = Math.min(99, n)
  }
  return cart
}
export function summarize(cart) {
  const lines = entries.filter((e) => cart[e.sku]).map((e) => ({ ...e, qty: cart[e.sku] }))
  const count = lines.reduce((n, l) => n + l.qty, 0)
  const total = lines.reduce((n, l) => n + l.qty * l.price, 0)
  return { lines, count, total }
}
