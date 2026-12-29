import { products, bundles, projects, entries, money, sku, price } from '../../domain/catalog.js'
import { loadBag, summarize } from '../../application/bag.js'
import { read, write } from '../../infrastructure/storage.js'
import { specs, art, icon, $, all } from '../components/ui.js'
import { storedShots, photograph, label } from './studio.js'

export const link = (url, name) => `<a class="underline" href="#${url}">${name} ${icon('arrow')}</a>`
const heading = (small, title, action = '') =>
  `<div class="spread-head"><div><div class="mono eyebrow">${small}</div><h1>${title}</h1></div>${action}</div>`
const cta = (path, text) => `<a class="pill" href="#/${path}">${text} ${icon('arrow')}</a>`
const camera = (i, k = false) => '#/camera/' + products[i].id + (k ? '?kit=1' : '')
const thumb = (i) => `<img alt="" src="${art(products[i].id + '-sm')}">`
const tile = (i) =>
  `<a class="tile" data-tone="${i}" href="${camera(i)}" aria-label="View ${products[i].name}"><img src="${art(products[i].id)}" loading="lazy" alt=""></a>`
const fav = read('favourites', [])
const saved = new Set(products.filter((p) => Array.isArray(fav) && fav.includes(p.id)).map((p) => p.id))
const cart = loadBag(read('basket', null), read('bag', []))
const heart = (i) =>
  `<button class="heart turn" data-save="${i}" aria-pressed="${saved.has(products[i].id)}" aria-label="Save ${products[i].name}">${icon('heart')}</button>`
export const count = () => ($('#count').textContent = summarize(cart).count)
export function favourite(i, notice) {
  const p = products[i]
  if (saved.has(p.id)) saved.delete(p.id)
  else saved.add(p.id)
  all('[data-save="' + i + '"]').forEach((b) => b.setAttribute('aria-pressed', String(saved.has(p.id))))
  notice(
    !write('favourites', [...saved])
      ? 'Storage unavailable'
      : saved.has(p.id)
        ? p.name + ' saved'
        : p.name + ' removed from saved',
  )
}
export function change(key, delta, notice) {
  const p = entries.find((e) => e.sku === key)
  if (!p) return
  const qty = (cart[key] || 0) + delta
  if (qty > 99) return notice('Limit of 99 per item')
  if (qty > 0) cart[key] = qty
  else delete cart[key]
  count()
  if (!write('basket', cart)) notice('Bag available for this session only')
  else if (delta > 0 && location.hash !== '#/bag')
    notice(p.name + (p.kit ? ' field kit' : '') + ' added', true)
}
export function comparison() {
  return products
    .map(
      (
        p,
        i,
      ) => `<article>${tile(i)}<h3><a href="${camera(i)}">${p.name}</a></h3><p class="category">${p.category}</p>${specs(p)}
 <div class="price between">${money(p.price)} ${cta('camera/' + p.id, 'Explore')}</div></article>`,
    )
    .join('')
}

const card = (i) => {
  const p = products[i]
  return `<article class="catalog-item">${tile(i)}${heart(i)}
 <div class="between"><small class="mono">${p.format}</small><small>${money(p.price)}</small></div>
 <h3><a href="${camera(i)}">${p.name}</a></h3>
 <p>${bundles[i].best} &nbsp; · &nbsp; ${p.lens}</p>
 <div class="card-actions between">${link(camera(i).slice(1), 'View camera')}<button data-add="${p.id}">Add to bag ${icon('plus')}</button></div></article>`
}
let filter = 3,
  order = 0
export function applyFilter(index, direction) {
  if (index !== undefined) filter = index
  if (direction !== undefined) order = direction
  const list = products.map((_, i) => i).filter((i) => filter === 3 || filter === i)
  list.sort((a, b) => order * (price(a) - price(b)))
  all('[data-filter]').forEach((btn) =>
    btn.setAttribute('aria-pressed', String(+btn.dataset.filter === filter)),
  )
  $('#results').innerHTML = list.map(card).join('')
  $('#sort').value = String(order)
}
export function shop() {
  return `<section class="wrap">
 ${heading('FRAME / Shop', 'The <em>collection</em>', link('models', 'Compare cameras'))}
 <div class="filterbar between"><div class="choices">${['All cameras', 'Analog', 'Instant', 'Digital'].map((s, i) => `<button data-filter="${(i + 3) % 4}">${s}</button>`).join('')}</div>
 <select id="sort" aria-label="Order by"><option value="0">Featured</option><option value="1">Price low to high</option><option value="-1">Price high to low</option></select></div>
 <div class="catalog-grid" id="results" aria-live="polite"></div>
 <a class="guide-promo" href="#/guide"><div><span class="mono">Camera guide</span><h2>Find your <em>Frame</em></h2></div><span class="turn">${icon('arrow')}</span></a>
 <p class="fine">Concept cameras with illustrative pricing. Explore a demo checkout with no payment.</p></section>`
}
export function product(i, k) {
  const p = products[i],
    b = bundles[i],
    proj = projects[i]
  return `<section class="detail"><div class="product-layout"><div class="showroom" data-tone="${i}">
 <div id="product-view"><img class="poster" alt="${p.category}" src="${art(p.id)}"></div>
 <div class="at-top between"><a class="back-link" href="#/shop">${icon('arrow')} All cameras</a>${heart(i)}</div>
 <div class="at-bottom"><span class="mono">Drag to rotate</span><div class="choices">
 ${['Studio', 'Front', 'Top', 'Back'].map((view, v) => `<button data-angle="${v}" aria-pressed="${v === 0}">${view}</button>`).join('')}</div></div>
 </div><div class="purchase">
 <div class="mono eyebrow">${p.category}</div>
 <h1>${p.name}</h1>
 <div class="amount" id="amount" aria-live="polite">${money(price(i, k))}</div><p>${p.text}</p>
 <div class="kit-options" role="group" aria-label="Choose a kit">${[false, true].map((kit) => `<button class="option" data-kit="${+kit}" aria-pressed="${k === kit}"><span class="between">${kit ? 'Field kit' : 'Standard'}<span>${kit ? '+ ' + money(b.extra) : 'Included'}</span></span><small>${kit ? 'Standard plus ' + b.items[0].toLowerCase() + b.items.slice(1) : b.includes}</small></button>`).join('')}</div>
 <button class="pill" id="add-kit" data-add="${sku(i, k)}">Add to bag ${icon('bag')}</button>
 <div class="aux between">${link('models', 'Compare cameras')}<button class="underline" data-try="${i}">Try a scene ${icon('arrow')}</button></div>
 <h3>Specifications</h3>${specs(p)}
 <p class="fine">Concept design. Prices and specifications are illustrative.</p>
 </div></div>
 <a class="feature" href="#/journal/${proj.slug}"><img class="landscape" src="${art(proj.slug)}" alt="${proj.alt}"><div><span class="mono">Field notes &nbsp; / &nbsp; Roll 0${i + 1}</span><h2>${proj.title}</h2><span class="underline">Read story ${icon('arrow')}</span></div></a>
 <div class="other-cameras between"><a class="back-link" href="${camera((i + 2) % 3)}">${icon('arrow')} ${products[(i + 2) % 3].name}</a>${link(camera((i + 1) % 3).slice(1), products[(i + 1) % 3].name)}</div></section>`
}
export function chooseKit(i, k) {
  all('[data-kit]').forEach((btn) => btn.setAttribute('aria-pressed', String(!!+btn.dataset.kit === k)))
  $('#amount').textContent = money(price(i, k))
  $('#add-kit').dataset.add = sku(i, k)
  history.replaceState(null, '', camera(i, k))
}

let choice = 0
export function guide() {
  return `<section class="wrap">${heading('Camera guide', 'What do you <em>shoot?</em>', link('models', 'Compare specs'))}
 <div class="intents choices">${bundles.map((b, i) => `<button data-intent="${i}" aria-pressed="${choice === i}">${b.best}</button>`).join('')}</div>
 <div id="answer" aria-live="polite">${match(choice)}</div></section>`
}
export function match(i) {
  choice = i
  const p = products[i]
  const reasons = [
    'A 35mm lens leaves room for the street around your subject. Manual focus gives you control, though each roll needs developing.',
    'Fixed focus keeps things simple when friends are moving in and out of the picture. Each shot uses a sheet of film that you can hand to someone on the spot.',
    'A wide aperture and full-frame sensor help in low light. Autofocus tracks movement, though this is the heaviest of the three cameras.',
  ]
  return `<div class="match"><a href="#/journal/${projects[i].slug}"><img class="landscape" alt="${projects[i].alt}" src="${art(projects[i].slug)}"><span class="underline">Read the ${projects[i].name} story ${icon('arrow')}</span></a><div>
 <div class="mono eyebrow">Our pick &nbsp; / &nbsp; ${money(p.price)}</div>
 <h2>${p.name}</h2><p>${reasons[i]}</p>${specs(p)}${cta('camera/' + p.id, 'Explore ' + p.name)}</div></div>`
}
export function savedPage() {
  const shots = storedShots()
  return `<section class="wrap">${heading('Saved on this device', 'My <em>roll</em>', link('viewfinder', 'Take a photo'))}
 ${shots.length ? `<div class="catalog-grid personal">${shots.map((s) => `<article><button class="cropped" data-shot="${s.id}" aria-label="View ${label(s)}">${photograph(s)}</button><div class="between"><span>${label(s)}</span><button class="remove" data-delete="${s.id}">Remove</button></div></article>`).join('')}</div>` : `<div class="blank"><p>You haven’t kept any photographs yet. Choose a location, take a shot and select “Keep in roll”.</p>${ctaView()}</div>`}
 <div class="spread-head second"><h2>Saved <em>cameras</em></h2>${link('/shop', 'Shop all')}</div>
 ${saved.size ? `<div class="catalog-grid">${products.map((p, i) => (saved.has(p.id) ? card(i) : '')).join('')}</div>` : '<p class="blank">Tap the heart on a camera to save it here.</p>'}
 </section>`
}
const ctaView = () => `<a class="pill" href="#viewfinder">Open viewfinder ${icon('arrow')}</a>`

let delivery = false,
  receipt = null
const empty = () =>
  `<section class="wrap">${heading('FRAME / Bag', 'Your bag is <em>empty</em>')}<div class="blank">${cta('shop', 'Shop cameras')}${link('/guide', 'Find your camera')}</div></section>`
function lineItem(e, editable) {
  const { i, kit, qty, sku: key, name } = e
  return `<article class="line-item"><a data-tone="${i}" href="${camera(i, kit)}" aria-label="View ${name}">${thumb(i)}</a><div>
 <div class="between"><a href="${camera(i, kit)}">${name}</a><span>${money(qty * e.price)}</span></div>
 <small>${e.title} · ${kit ? 'Field kit' : 'Standard'}${editable ? '' : ' · Qty ' + qty}</small>
 ${kit ? `<p>${bundles[i].items}</p>` : ''}
 ${editable ? `<div class="between"><div class="qty"><button data-item="${key}" data-step="-1" aria-label="Decrease ${name} quantity">−</button>${qty}<button data-item="${key}" data-step="1" aria-label="Increase ${name} quantity">+</button></div><button data-item="${key}" data-step="-99" class="remove">Remove</button></div>` : ''}</div></article>`
}
export function checkout(page) {
  const done = page === 'receipt',
    edit = page === 'bag'
  const basket = done ? receipt : summarize(cart)
  if (!basket?.count) return empty()
  const { lines, total, count } = basket
  const freight = done ? basket.freight : delivery && !edit ? 350 : 0
  const title = done ? 'Demo <em>complete</em>' : edit ? 'Your <em>bag</em>' : 'Review <em>order</em>'
  return `<section class="wrap">${heading(edit ? 'FRAME / ' + count + (count === 1 ? ' item' : ' items') : 'Demo checkout', title, edit || done ? link('/shop', 'Continue shopping') : link('/bag', 'Edit bag'))}
 <div class="cart-layout"><div>${lines.map((e) => lineItem(e, edit)).join('')}</div>
 <section class="summary"><h3>${done ? 'Demo receipt' : 'Summary'}</h3>
 ${!edit && !done ? `<div class="choices"><button aria-pressed="${!delivery}" data-ship="0">Pick up</button><button aria-pressed="${delivery}" data-ship="1">Delivery</button></div>` : ''}
 <dl><div><dt>Subtotal</dt><dd>${money(total)}</dd></div>
 ${!edit ? `<div><dt>${freight ? 'Delivery' : 'Pick up'}</dt><dd>${freight ? money(freight) : 'Free'}</dd></div>` : ''}
 <div><dt>${edit ? 'Bag total' : 'Total'}</dt><dd>${money(total + freight)}</dd></div></dl>
 <p>${done ? 'Demo finished. No payment was taken and no order was sent.' : 'This is a demo. No payment or personal information is collected.'}</p>
 ${edit ? cta('checkout', 'Demo checkout') : done ? cta('journal', 'Visit the journal') : '<button id="confirm-demo" class="pill">Complete demo ' + icon('tick') + '</button>'}
 </section></div></section>`
}
export function ship(value) {
  delivery = value
}
export function complete() {
  receipt = { ...summarize(cart), freight: delivery ? 350 : 0 }
  if (!receipt.count) return
  for (const key of Object.keys(cart)) delete cart[key]
  write('basket', cart)
  count()
  delivery = false
  location.hash = '/receipt'
}
