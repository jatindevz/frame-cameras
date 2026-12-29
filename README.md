# FRAME camera collection

[Explore FRAME](https://frame-cameras.vercel.app/) · [Shop](https://frame-cameras.vercel.app/#/shop) · [Photo journal](https://frame-cameras.vercel.app/#/journal) · [Build checks](https://github.com/jatindevz/frame-cameras/actions/workflows/storefront.yml)

Turn three cameras in 3D, follow the filmstrip through an instant print and explore the inside of a lens. Try a photograph in the virtual viewfinder and take home a JPEG.

[![The Riviera viewed from an orange roadster](public/media/riviera.webp)](https://frame-cameras.vercel.app/#viewfinder)

Scroll one screen at a time or click the next arrow to see the film roll and instant print. Choose **Inside** and then **Through the lens** for the viewfinder reveal. The collection, stories, comparison and bag can also be opened directly.

## Run the site

Use Node.js 24, npm and Python 3. The repository includes the runtime libraries and fonts.

```sh
git clone https://github.com/jatindevz/frame-cameras.git
cd frame-cameras
npm ci
npm start
```

Open [the local preview](http://127.0.0.1:5179/). After edits, run `npm run build` again and refresh the page. Serve the generated `dist/` directory on any static host. GitHub Actions runs the checks and archives the build on pushes to `main`. Vercel independently runs `npm run check` on the same branch and publishes `dist/` after the checks pass.

## Explore

Scroll down or sideways in the collection. The arrows and thumbnails take you directly to each camera. Drag a model or focus it and use the arrow keys. Press Home to reset its angle. Continue down for the lens construction, virtual viewfinder and camera comparison.

Motion starts on by default. The header switch remembers your choice in this browser. [Smooth demonstration](http://127.0.0.1:5179/?motion=smooth) enables motion for one visit. Audio starts muted and uses synthesized shutter sounds.

## Pages

- [Shop](http://127.0.0.1:5179/#/shop) filters by camera type, sorts by price and opens a dedicated product page. Each product has four 3D angles, a standard package and a field kit. The URL preserves the selected kit, for example [Frame 03 with field kit](http://127.0.0.1:5179/#/camera/digital?kit=1).
- [Camera guide](http://127.0.0.1:5179/#/guide) recommends one of three cameras based on the intended subject. [Comparison](http://127.0.0.1:5179/#models) lists specifications and prices.
- [Journal](http://127.0.0.1:5179/#/journal) lets visitors choose a photo essay, enlarge a frame and try the scene in the [viewfinder](http://127.0.0.1:5179/#viewfinder).
- [My roll](http://127.0.0.1:5179/#/saved) shows favourite cameras and up to 60 shots. The browser stores only the location, lens setting, crop, look and capture time. Download a JPEG to keep a separate copy.
- [Bag](http://127.0.0.1:5179/#/bag) keeps the selected quantities and kits in this browser. The demo checkout offers pickup or simulated delivery for ₹350. Completing the demo clears this browser’s bag and shows a temporary receipt. No customer data is collected.

## Verify

Run `npm test` to check the camera geometry and framing, scroll reversals, model changes at several refresh rates, reduced motion, component steps, studio framing, catalog variants, old bag migration, saved compositions and asset paths. [The optional performance overlay](http://127.0.0.1:5179/?motion=smooth&profile) shows submitted poses and time between render callbacks. It collects no remote telemetry. Timing depends on the device and browser.

## Project structure

| Folder | Responsibility |
| --- | --- |
| [src/domain](src/domain) | Camera definitions, pricing, kit identifiers and photo essays |
| [src/application](src/application) | Bag contents, migration of older selections and total calculations |
| [src/infrastructure](src/infrastructure) | Browser storage |
| [src/presentation](src/presentation) | Pages, components, viewfinder, styles and 3D scene |
| [public](public) | Local photography, fonts, libraries and license notices |
| [scripts](scripts) | Static export and import resolution |
| [tests](tests) | Camera geometry, motion, shopping logic and built storefront checks |

See [artwork and licenses](ASSETS.md) for generated image prompts and third-party notices.

FRAME is a concept storefront. Prices and specifications are illustrative. The virtual viewfinder uses generated photography and never requests access to your camera. The demo collects no payments and sends no orders.
