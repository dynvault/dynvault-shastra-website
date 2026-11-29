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
| `npm start`         | Serve the production build                                       |
| `npm run lint`      | ESLint (includes React Compiler rules)                           |
| `npm run typecheck` | Generate route types and run `tsc --noEmit`                      |
| `npm run assets`    | Web images, logos and the cap bark texture from `../shastra/`    |
| `npm run model`     | Optimised 3D tracker from `../shastra/tracker.glb`               |

Both asset scripts only **read** `../shastra/`; originals are never modified.

## Experience

The page is one continuous story. Each chapter is a "sheet" that slides over
the previous one, alternating emerald and white.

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

### Colour and gradient system

Only Emerald, White and Tangerine. `globals.css` derives a tonal scale
(`--emerald-deep`, `--emerald-lift`, `--emerald-glow`, `--emerald-mist`,
`--tangerine-warm`, `--tangerine-haze`) by OKLab mixing, and composes them into
section environments (`--env-emerald`, `--env-horizon`, `--env-dawn`,
`--env-mist`, `--env-light`). `<Section tone>` picks an environment; dark tones
also drive the header. Contrast is verified at each gradient's lightest point
(documented in `globals.css`). Gradients are static CSS backgrounds: no
blend modes, filters or animated gradients on large areas.

### Motion architecture

- `src/lib/gsap.ts` registers GSAP plugins once.
- `components/motion/SmoothScroll.tsx` runs Lenis on GSAP's ticker so Lenis and
  ScrollTrigger share one frame (lerp 0.14, native touch scrolling,
  `ignoreMobileResize`). Lenis handles anchor links with a header offset;
  `lib/scroll.ts` exposes the instance for programmatic scrolling.
- `components/motion/ScrollEffects.tsx` is a single controller for
  declarative effects; server-rendered sections opt in with attributes such as
  `data-reveal`, `data-reveal-stagger`, `data-parallax`, `data-words`,
  `data-scale-in`, `data-grow-y` and `data-tone="emerald"` (header colour).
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
  fonts/               self-hosted Inter + Inter Tight (SIL OFL)
```

## Content and brand rules

- All product copy is in `src/content/product.ts`, sourced from the pitch deck
  via `productinfo.md`. Keep qualifiers such as "about" and "target".
- Pricing, market sizing, rollout targets, warranty, installation terms and
  team details are excluded until approved. Sub-gateway is excluded. Gateway
  CCTV, warning sign, lamp and beacon are not showcased.
- App screens come from the deck mockups and are captioned as sample data.
- Colours: only Emerald `#033D27`, White `#FFFFFF` and Tangerine `#FF9559`, plus
  tints of these (`globals.css`). The tangerine rim light in the 3D scene uses
  the same brand value.

## Open items

- `site.contact.href` in `src/content/site.ts` is a placeholder (`#contact`).
- Search indexing is disabled (`site.allowIndexing = false`) until approval.
# shastra-website
# shastra-website
