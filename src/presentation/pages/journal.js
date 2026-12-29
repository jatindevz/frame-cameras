import { projects, products } from '../../domain/catalog.js'
import { art, icon, $, all } from '../components/ui.js'

const number = (i) => '0' + (i + 1)
const storyLink = (i) => '#/journal/' + projects[i].slug
const locationLine = (p, i) =>
  `<span class="mono">Roll ${number(i)} &nbsp; / &nbsp; ${p.country} &nbsp; · &nbsp; ${p.time}</span>`
const photo = (p) => `<img class="landscape" src="${art(p.slug)}" alt="${p.alt}">`
const exposure = (i, j) =>
  `<span class="exposure" role="img" aria-label="${projects[i].frames[j]}" style="background-image:url('${art(i ? 'travel' : 'roll')}');background-position:${[0.4, 50, 99.6][j]}% ${i === 2 ? 99.3 : 0.7}%"></span>`

export function journalTiles() {
  return projects
    .map(
      (
        p,
        i,
      ) => `<a class="journal-card" href="${storyLink(i)}"><div>${photo(p)}<span class="mono">Roll ${number(i)}</span></div>
 <div class="between"><h3>${p.name}</h3>${icon('arrow')}</div><p>${p.headline}</p></a>`,
    )
    .join('')
}
const arrows = (name, what) =>
  `<div class="paging"><button class="turn back" aria-label="Previous ${what}" data-${name}="-1">${icon('arrow')}</button><button class="turn" aria-label="Next ${what}" data-${name}="1">${icon('arrow')}</button></div>`
let active = 0
function spread() {
  const p = projects[active]
  return `<div class="hero-scene" data-slug="${p.slug}">${photo(p)}</div>
 <div class="journal-copy">${locationLine(p, active)}
 <h1>${p.title}</h1><p>${p.headline}</p>
 <a class="pill" href="${storyLink(active)}">Read story ${icon('arrow')}</a></div>`
}
export function journal() {
  return `<section class="journal">
  <div class="current-spread" aria-live="polite">${spread()}</div>
  <div class="journal-index between"><div class="edition">${projects.map((p, i) => `<button data-edition="${i}" aria-label="${p.name}" aria-pressed="${active === i}">${photo(p)}<span>${p.name}</span></button>`).join('')}</div>${arrows('roll', 'story')}</div>
 </section>`
}
export function turnRoll(i) {
  active = (i + projects.length) % projects.length
  $('.current-spread').innerHTML = spread()
  all('[data-edition]').forEach((el, j) => el.setAttribute('aria-pressed', String(j === active)))
}
export function changeRoll(delta) {
  turnRoll(active + delta)
}
export function article(i) {
  active = i
  const p = projects[i],
    next = (i + 1) % projects.length,
    model = products[i]
  return `<article class="essay">
 <div class="story-hero"><div class="hero-scene" data-slug="${p.slug}">${photo(p)}</div>
 <a href="#/journal" class="back-link">${icon('arrow')} All stories</a>
 <div>${locationLine(p, i)}<h1>${p.title}</h1></div></div>
 <div class="reading">
  <div class="story-lead"><div><span class="mono eyebrow">${p.label}</span><h2>${p.headline}</h2></div><p>${p.intro}</p></div>
  <div class="contact-sheet">${p.frames.map((caption, j) => `<button data-frame="${j}" aria-label="Enlarge ${caption}">${exposure(i, j)}<span class="between"><span>${number(j)} &nbsp; ${caption}</span>${icon('plus')}</span></button>`).join('')}</div>
  <div class="story-lead lesson"><h2>${p.lesson}</h2><div><p>${p.lessonText}</p><p>${p.exercise}</p><button class="pill" data-try="${i}">Try this scene ${icon('arrow')}</button></div></div>
 </div>
 <div class="article-links"><a href="#/camera/${model.id}"><img src="${art(model.id + '-sm')}" alt=""><div><span class="mono">Featured camera</span><h3>${model.name} ${icon('arrow')}</h3></div></a>
 <a href="${storyLink(next)}"><div><span class="mono">Next story</span><h3>${projects[next].name} ${icon('arrow')}</h3></div></a></div></article>`
}
export function pop(j) {
  const dialog = $('#image-pop')
  let current = j
  function draw() {
    const name = projects[active].frames[current]
    $('.pop-content').innerHTML =
      `${exposure(active, current)}<div class="between"><span>${number(current)} &nbsp; ${name}</span>${arrows('move', 'photo')}</div>`
  }
  function move(delta) {
    current = (current + delta + 3) % 3
    draw()
  }
  dialog.onclick = (e) => {
    if (e.target.closest('.close') || e.target === dialog) return dialog.close()
    const btn = e.target.closest('[data-move]')
    if (btn) {
      move(+btn.dataset.move)
      dialog.querySelector('[data-move="' + btn.dataset.move + '"]').focus()
    }
  }
  dialog.onkeydown = (e) => {
    if (['ArrowRight', 'ArrowLeft'].includes(e.key)) {
      e.preventDefault()
      move(e.key === 'ArrowRight' ? 1 : -1)
    }
  }
  draw()
  dialog.showModal()
}
