# SHASTRA Product Website

Marketing site for **SHASTRA**, the tree-protection system by DynVault Pvt Ltd.
Next.js (App Router), React, TypeScript, React Three Fiber, GSAP/ScrollTrigger,
Lenis and Motion.

Project rules, design system and product facts live in `CLAUDE.md`,
`DESIGN.md`, `SKILL.md` and `productinfo.md`.

## Getting started

```bash
npm install
npm run dev        # http://localhost:3000
```

## Scripts

| Command             | Purpose                                                          |
| ------------------- | ---------------------------------------------------------------- |
| `npm run dev`       | Development server                                               |
| `npm run build`     | Production build                                                 |
| `npm start`         | Serve the build with Cloudflare's local server                    |
| `npm run images`    | Every page picture in every size, after adding or replacing one  |
| `npm run lint`      | ESLint (includes React Compiler rules)                           |
| `npm run typecheck` | Generate route types and run `tsc --noEmit`                      |
| `npm run assets`    | Web images, logos and the cap bark texture from `../shastra/`    |
| `npm run model`     | Optimised 3D tracker from `../shastra/tracker.glb`               |

Both asset scripts only **read** `../shastra/`; originals are never modified.

## Hosting on Cloudflare Workers

The build writes plain files to `out` (`output: "export"`).

| Setting in Cloudflare | Value |
| --- | --- |
| Build command | `npm run build` |
| Deploy command | `npx wrangler deploy` |
| Variable `NEXT_PUBLIC_SITE_URL` | The production address |

`public/_headers` sets the response headers, `.nvmrc` the Node version. There is no server: Next's `headers()`, server
actions, Cache Components and image resizing on request do not work here. No file may be larger than 25 MiB,
so `npm run build` leaves the original videos (`public/assets/video`) out of `out`; the page uses the copies in
`public/assets/testimonials`.
`worker/index.ts` serves the growers' videos in parts so that Safari and iPhones can play them. `wrangler.jsonc` runs it for
`/assets/testimonials/*` only. It needs a Cloudflare Workers project deployed with `npx wrangler deploy`; a Pages project ignores it.
`vercel.json` keeps the security headers while the site is still on Vercel; delete it after the move.

Put this site on the same parent domain as the Dynvault site (`shastra.example.com` and `example.com`): Chrome and Edge
then load it in the background before a visitor clicks through (`Supports-Loading-Mode` in `_headers`,
`src/lib/prerender.ts`). On two `*.pages.dev` addresses browsers do not allow this.
Safari and Firefox cannot load a page in the background. For them the build writes `out/preload.json`
(`scripts/write-preload-list.mjs`), a list of the files this site opens with, and the Dynvault site fetches those ahead of a
click. `_headers` allows `https://dynvault.in` to do so.

A click on Dynvault's "Explore SHASTRA" crosses over with the mark: this page opens on the same picture the Dynvault site
ends with (`src/lib/arrival.ts`), then brings in its content. Change both sites together, and publish them together.

## Experience

The page is one continuous story. Each chapter is a "sheet" that slides over
the previous one, on white, lavender and onyx.

1. **Hero** (pinned): the real 3D tracker turns and separates into its
   assemblies, labelled with the pitch deck's own part names.
2. **Problem**: the deck headline brightens word by word as you scroll.
3. **Solution**: the bark-tone cap scales into place.
4. **How it works** (pinned on desktop): tracker → gateway → phone, steps
   activate with a progress line; transport labels (LoRa, NB-IoT + satellite).
5. **Tracker**: one composition holding the heading, the official renders,
   view selectors, the active view's number and caption, the battery-life
   highlight and the specifications. On screens ≥1200 × 700 (motion allowed)
   the whole composition is sticky and scrolling steps through Side View →
   Inside → Cap & Antenna → Exploded View. Selecting a view never scrolls the
   page. Smaller screens and reduced motion: same composition in normal flow.
   No JS: a static four-view gallery with the specifications.
6. **Gateway**: sticky tower with a height meter; parallax enclosure render.
7. **App**, **Customer value**, **Who it's for**, **Get in touch**.

### Colour

The Dynvault website's theme, the Dynvault brand palette: white, ink and cornflower. Tokens are in `src/app/globals.css`, rules in `DESIGN.md` §3.

### Motion architecture

- `src/lib/gsap.ts` registers GSAP plugins once.
- `components/motion/SmoothScroll.tsx` runs Lenis on GSAP's ticker so Lenis and
  ScrollTrigger share one frame (lerp 0.14, native touch scrolling,
  `ignoreMobileResize`). Lenis handles anchor links with a header offset;
  `lib/scroll.ts` exposes the instance for programmatic scrolling.
- `components/motion/ScrollEffects.tsx` is a single controller for
  declarative effects; server-rendered sections opt in with attributes such as
  `data-reveal`, `data-reveal-stagger`, `data-parallax`, `data-words`,
  `data-scale-in`, `data-grow-y`.
  It is rendered last in `page.tsx` so it runs after the sections hydrate.
- Pinned timelines (hero, how it works) live in their own client components and
  use `refreshPriority: 1`; all triggers re-measure when the page height changes.
- Reveals animate opacity only, and focusing unrevealed content reveals it, so
  keyboard users never meet hidden controls.

### Fallbacks

- **Reduced motion**: no smoothing, pins, scrubs or idle rotation; sections
  render as a normal document (CSS story layouts are gated on
  `prefers-reduced-motion: no-preference`).
- **No WebGL / model error**: the canvas is never mounted (or an error boundary
  removes it) and the official renders tell the same story: upright tracker,
  then the official exploded render.
- **No JavaScript**: the `js` class is never set, so every story layout falls
  back to a stacked page with all content visible.

## 3D tracker

`npm run model` turns the 16.9 MB original into a ~1.3 MB web model.

Diagnosis of the original `tracker.glb`:

| Problem in the export                                                          | Fix                                              |
| ------------------------------------------------------------------------------ | ------------------------------------------------ |
| `SH_Cutaway_Cutter`, a Blender boolean helper, is exported as a solid box that fully encloses the tracker, so it renders as a grey block | Node removed |
| Device sits ~63 units from the origin under two opposing root rotations        | Transforms baked, model centred                  |
| 769 meshes (~770 draw calls), 333k triangles, float geometry                   | Grouped by assembly, merged by material (31 meshes), simplified to 127k triangles, quantised, Meshopt-compressed |
| Bark-tone cap material has no texture (renders white)                          | At runtime, a texture cut from the official top-down cap render (T4) is projected onto the cap |
| Transmission materials force an extra render pass                              | Made opaque at runtime                           |
| 3.8 MB PNG roughness texture                                                   | Resized to 1024 px WebP                           |

Assemblies, in the order of the deck's exploded render: `body`, `battery`,
`electronics`, `seal`, `mount`, `antenna`, `cap`. The seal ring is not labelled
because the deck does not label it.

`three` is pinned to **0.182.0**: React Three Fiber 9.8 still creates a
`THREE.Clock`, which r183+ logs as deprecated on every page load.

## 3D tree

`scripts/tree/` builds the sandalwood (steps in `assets-src/tree/SOURCES.md`); `npm run model:tree` makes the web copy.

- **Leaves**: real leaf scans packed into one atlas (`prepare_textures.py`), on folded blades along real twigs
  (`build_tree.py`). Each leaf's tone and give are in the model's second UV set, read by
  `components/three/tree/foliage.ts`, which also lets sunlight through the blades and moves them in a light breeze.
- **Breeze**: 30 frames a second while leaves are in view; it dies down 9 s after the last scroll, and never runs with
  reduced motion.
- **Lighter**: `optimize-tree.mjs` leaves out what the camera never sees (`find-visible.mjs`; run `npm run model:tree`
  again after changing the camera's path) and halves the leaves' folds. On a weak graphics chip the scene lowers its
  own pixel ratio while scrolling (`KeepPace`, `InstallCanvas.tsx`).
- **Cost**: the close-up draws no leaves (`crownInView`), the shadow map is redrawn only when something in it moves, the
  sprays are drawn nearest first, and the tracker's enclosed parts are not drawn in the installation.

After changing the tree, with the built site running: `node scripts/solution-stills.mjs`; render the gateway's farms
(`~/tools/blender/blender -b assets-src/tree/sandalwood-tree.blend --python scripts/tree/render_groves.py`, about 4
minutes) and run `node scripts/farms-scene-assets.mjs`; put the printed sizes in `src/content/media.ts`; then
`npm run images` and build again.
If the crown's size changed, update `TREE_EXTENT` (`install.framing.ts`) from the build's printed extent.

## Structure

```text
scripts/               prepare-assets.mjs, optimize-model.mjs
public/assets/         renders, app screens, logos, models/
src/
  app/                 layout, page, globals.css (tokens), icon
  lib/gsap.ts          GSAP + ScrollTrigger registration
  components/
    layout/            SiteHeader, MobileNav (Motion), SiteFooter
    motion/            SmoothScroll (Lenis), ScrollEffects
    three/             TrackerCanvas, TrackerModel, ModelBoundary, tracker.config
    sections/          hero/, how-it-works/, tracker/, gateway/ and simple sections
    ui/                Section, SectionHeading, SpecTable, FeatureList, Icon, Logo …
  content/             product.ts (all copy), media.ts, site.ts
  fonts/               self-hosted Host Grotesk (SIL OFL)
```

## Content and brand rules

- All product copy is in `src/content/product.ts`, sourced from the pitch deck
  via `productinfo.md`. Keep qualifiers such as "about" and "target".
- Pricing, market sizing, rollout targets, warranty, installation terms and
  team details are excluded until approved. Sub-gateway is excluded. Gateway
  CCTV, warning sign, lamp and beacon are not showcased.
- App screens come from the deck mockups and are captioned as sample data.
- Colours: `DESIGN.md` §3.

## Open items

- `site.contact.href` in `src/content/site.ts` is a placeholder (`#contact`).
- Search indexing is on (`site.allowIndexing` in `src/content/site.ts`), approved by the owner on 2026-12-31.
# shastra-website
# shastra-website
