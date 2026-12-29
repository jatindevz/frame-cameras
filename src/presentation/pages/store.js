import { products, projects } from '../../domain/catalog.js'
import { write } from '../../infrastructure/storage.js'
import { $, all } from '../components/ui.js'
import { storedShots } from './studio.js'
import { journalTiles, journal, article, pop, turnRoll, changeRoll } from './journal.js'
import {
  shop,
  product,
  applyFilter,
  chooseKit,
  savedPage,
  comparison,
  guide,
  match,
  count,
  favourite,
  change,
  checkout,
  ship,
  complete,
} from './shopping.js'

let timer
export function notice(message, cart = false) {
  const node = $('#notice')
  clearTimeout(timer)
  node.textContent = message
  if (cart) {
    const a = document.createElement('a')
    a.textContent = 'View bag'
    a.href = '#/bag'
    node.append(a)
  }
  node.classList.add('show')
  timer = setTimeout(() => node.classList.remove('show'), 3200)
}

export function store({ menu, mount, angle, view, returnTo }) {
  const pages = $('#pages'),
    home = $('main'),
    foot = $('footer'),
    title = document.title
  const positions = new Map()
  let current = '',
    i = -1
  $('.compare').innerHTML = comparison()
  $('.journal-tiles').innerHTML = journalTiles()
  count()
  $('#open-bag').onclick = () => {
    menu(false)
    location.hash = '/bag'
  }
  function render(refresh = false) {
    menu(false)
    $('#notice').classList.remove('show')
    all('dialog[open]').forEach((d) => d.close())
    const hash = location.hash
    if (current) positions.set(current, pages.scrollTop)
    mount(null)
    if (!hash.startsWith('#/')) {
      current = ''
      pages.hidden = true
      pages.replaceChildren()
      document.body.classList.remove('has-page')
      home.inert = foot.inert = false
      document.title = title
      return
    }
    current = hash.split('?')[0]
    const [, route, slug] = current.split('/')
    const labels = {
      shop: 'Shop',
      bag: 'Your bag',
      checkout: 'Demo checkout',
      receipt: 'Demo receipt',
      guide: 'Camera guide',
      saved: 'Saved',
      journal: 'Journal',
    }
    i = products.findIndex((p) => p.id === slug)
    const j = projects.findIndex((p) => p.slug === slug)
    const kit = new URLSearchParams(hash.split('?')[1]).get('kit') === '1'
    let html,
      name = labels[route],
      nav = '#/shop'
    switch (route) {
      case 'journal':
        nav = '#/journal'
        html = j < 0 ? journal() : article(j)
        if (j >= 0) name = projects[j].name
        break
      case 'camera':
        if (i >= 0) {
          html = product(i, kit)
          name = products[i].name
          break
        }
      // Unknown cameras always lead back to the catalog.
      case 'shop':
        html = shop()
        name = 'Shop'
        break
      case 'saved':
        html = savedPage()
        nav = '#/saved'
        break
      case 'guide':
        html = guide()
        break
      case 'bag':
      case 'checkout':
      case 'receipt':
        html = checkout(route)
        break
      default:
        html = shop()
        name = 'Shop'
    }
    document.title = name + ' — FRAME'
    document.body.classList.add('has-page')
    home.inert = foot.inert = true
    all('nav a').forEach((a) => a.setAttribute('aria-current', String(a.hash === nav)))
    pages.hidden = false
    pages.classList.toggle('refresh', refresh)
    pages.innerHTML = html
    if ($('#results')) applyFilter()
    if ($('#product-view')) mount(i, $('#product-view'))
    pages.scrollTop =
      refresh || ['shop', 'saved', 'journal'].includes(route) ? positions.get(current) || 0 : 0
    if (!refresh) pages.focus({ preventScroll: true })
  }
  pages.addEventListener('change', (e) => {
    if (e.target.id === 'sort') applyFilter(undefined, +e.target.value)
  })
  pages.addEventListener('click', (e) => {
    const b = e.target.closest('button')
    if (!b) return
    const d = b.dataset
    const redraw = () => {
      const key = Object.keys(d)[0]
      render(true)
      all('#pages button')
        .find((btn) => btn.dataset[key] === d[key] && btn.dataset.step === d.step)
        ?.focus({ preventScroll: true })
    }
    if ('intent' in d) {
      all('[data-intent]').forEach((btn) => btn.setAttribute('aria-pressed', String(btn === b)))
      $('#answer').innerHTML = match(+d.intent)
    }
    if ('try' in d) {
      view.scene(+d.try)
      location.hash = 'viewfinder'
    }
    if ('filter' in d) applyFilter(+d.filter)
    if ('kit' in d) chooseKit(i, !!+d.kit)
    if ('angle' in d) angle(+d.angle)
    if ('add' in d) change(d.add, 1, notice)
    if ('save' in d) {
      favourite(+d.save, notice)
      if (current === '#/saved') redraw()
    }
    if ('ship' in d) {
      ship(!!+d.ship)
      redraw()
    }
    if ('item' in d) {
      change(d.item, +d.step, notice)
      redraw()
    }
    if ('edition' in d) turnRoll(+d.edition)
    if ('roll' in d) changeRoll(+d.roll)
    if ('frame' in d) pop(+d.frame)
    if ('shot' in d) {
      const shot = storedShots().find((s) => s.id === +d.shot)
      if (shot) view.print(shot, true)
    }
    if ('delete' in d) {
      const remaining = storedShots().filter((s) => s.id !== +d.delete)
      if (write('shots', remaining)) redraw()
      else notice('Could not update the roll')
    }
    if (b.id === 'confirm-demo') complete()
  })
  document.addEventListener('keydown', (e) => {
    if (!current || $('dialog[open]') || e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return
    if (current === '#/journal' && ['ArrowLeft', 'ArrowRight'].includes(e.key))
      changeRoll(e.key === 'ArrowLeft' ? -1 : 1)
  })
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a')
    if (a?.hash && a.hash === location.hash && current) {
      menu(false)
      pages.scrollTo({ top: 0 })
    }
  })
  window.addEventListener('hashchange', () => {
    render()
    if (!current) returnTo(location.hash)
  })
  if (location.hash.startsWith('#/')) render()
}
