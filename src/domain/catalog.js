export const products = [
  {
    name: 'Frame 01',
    title: 'Analog',
    accent: 'Allure',
    description: 'A silver rangefinder with a 35mm f/2 lens and full manual control.',
    id: 'analog',
    category: '35mm film camera',
    price: 24999,
    format: '35mm film',
    lens: '35mm f/2',
    weight: '470 g',
    focus: 'Manual',
    text: 'A silver rangefinder for street photography. Set the exposure with the knurled dial and turn the focus ring until the two images align.',
  },
  {
    name: 'Frame 02',
    title: 'Instant',
    accent: 'Glow',
    description: 'An instant camera with a built-in flash for portraits after sunset.',
    id: 'instant',
    category: 'Instant film camera',
    price: 12999,
    format: 'Instant film',
    lens: '60mm f/12.7',
    weight: '330 g',
    focus: 'Fixed',
    text: 'A pocket of sunshine with a built-in flash. Frame the moment through the square finder and watch a print slip out beneath the lens.',
  },
  {
    name: 'Frame 03',
    title: 'Digital',
    accent: 'Noir',
    description: 'A full-frame sensor and a 24–70mm zoom for shooting after dark.',
    id: 'digital',
    category: 'Mirrorless camera',
    price: 89999,
    format: 'Full-frame digital',
    lens: '24–70mm f/2.8',
    weight: '645 g',
    focus: 'Autofocus',
    text: 'A deep grip, a raised electronic viewfinder and an interchangeable zoom. Move from a wide landscape to a tight portrait without changing lenses.',
  },
]
export const money = (n) => '₹' + n.toLocaleString('en-IN')

export const projects = [
  {
    slug: 'riviera',
    name: 'The Riviera',
    title: 'The <em>Riviera</em>',
    country: 'Italy',
    time: '17:20',
    label: 'Street photography',
    headline: 'The long way home',
    intro:
      'The road bends just enough to hide the next town. There is a bright orange roadster in the last patch of sun. For a moment the coast belongs to those two colours, orange and blue.',
    lesson: 'Follow one colour',
    lessonText:
      'Start with the red of the scooter. Find the same shade in a headscarf, then again in the beach umbrellas. The repeated colour holds a roll of otherwise unrelated photographs together.',
    exercise:
      'Try 35 mm. Place the car in the lower right and leave room for the coast to recede into the distance.',
    frames: ['A scooter at rest', 'Scarf in the wind', 'Stripes on the shore'],
    alt: 'An orange roadster on a sunlit Mediterranean road',
  },
  {
    slug: 'palms',
    name: 'Palm Springs',
    title: 'Palm <em>Springs</em>',
    country: 'California',
    time: '13:05',
    label: 'Instant colour',
    headline: 'Poolside, high noon',
    intro:
      'The pool is empty apart from a plastic flamingo. A diving board points at a yellow umbrella, and its shadow makes a second, darker board across the wall.',
    lesson: 'Look for a pair',
    lessonText:
      'The two tail lights point in one direction. The stripes overhead repeat on the towel. A floating ring casts a perfect second circle. Pairing shapes gives these instant prints their rhythm.',
    exercise:
      'Choose 50 mm and bring the yellow stripes together. If the parasol takes up too much space, switch to 35 mm.',
    frames: ['Pink chrome', 'Under the parasol', 'A second circle'],
    alt: 'A pink desert motel with a turquoise pool and yellow parasol',
  },
  {
    slug: 'tokyo',
    name: 'Tokyo',
    title: '<em>Tokyo</em>',
    country: 'Japan',
    time: '22:48',
    label: 'Night photography',
    headline: 'When the rain clears',
    intro:
      'The rain eases off and the pavement keeps all the light. A red umbrella crosses the alley. The reflection lasts a fraction of a second longer than the person carrying it.',
    lesson: 'Give the shadows room',
    lessonText:
      'Let the shop windows go dark at the edges. One lantern is enough to light the cook. Watch how the red umbrellas break up a crossing and how the tail lights draw a line back into the frame.',
    exercise:
      'Try a wide 24 mm crop with the umbrella in the middle. Switch to the monochrome look and see where your eye goes first.',
    frames: ['Late service', 'Crossing in red', 'Last taxi'],
    alt: 'A red umbrella reflected on a blue Tokyo street at night',
  },
]
export const bundles = [
  {
    extra: 2999,
    items: 'Two rolls of colour film and a leather strap',
    includes: 'Rangefinder, 35mm lens, lens cap and strap',
    best: 'Street & travel',
  },
  {
    extra: 1999,
    items: 'Two packs of instant film and a soft case',
    includes: 'Instant camera, wrist strap and charging cable',
    best: 'Parties & portraits',
  },
  {
    extra: 5999,
    items: 'A spare battery and a 128 GB memory card',
    includes: 'Camera body, 24–70mm lens, battery, charger and strap',
    best: 'Low light & action',
  },
]
export function price(i, kit) {
  return products[i].price + (kit ? bundles[i].extra : 0)
}
export function sku(i, k) {
  return products[i].id + (k ? '-kit' : '')
}
export function catalog() {
  return products.flatMap((p, i) =>
    [false, true].map((kit) => ({ ...p, kit, i, sku: sku(i, kit), price: price(i, kit) })),
  )
}
export const entries = catalog()
