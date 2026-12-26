# SHASTRA — Website Design System

## 1. Overview

**Product:** SHASTRA  
**Company:** DynVault Pvt Ltd  
**Website type:** Premium product and technology website  
**Audience:** Tree growers, plantation owners, institutions and relevant forestry stakeholders.

### Brand character

SHASTRA should feel:

- Premium and trustworthy.
- Nature-inspired, without looking like a generic environmental website.
- Technologically advanced.
- Precise and engineered.
- Minimal, confident and product-focused.
- Bespoke: art-directed by a product design team, never assembled from a template.

The website should communicate the physical product clearly. Product imagery and the real tracker model should be central to the experience.

## 2. Design principles

### Product before decoration

Show the real tracker, gateway and their relationship. Decorative effects must never obscure the product. The real SHASTRA product is the centre of attention in every section where it appears.

### Clarity before complexity

Visitors should quickly understand what SHASTRA does, how it works and why it matters.

### Premium restraint

Use generous whitespace, deliberate typography, carefully composed sections and subtle visual details. The aim is not to look complicated; it is to look exceptionally well designed.

### Nature meets engineering

Combine natural visual cues with precise technical layouts. Avoid excessive leaves, gradients, generic forest imagery and cliché sustainability illustrations.

### Motion with purpose

Use motion to explain product details, guide attention and create continuity between sections. Never animate only for decoration.

### Bespoke, not templated

Every section has its own visual purpose and composition. Consistency comes from the shared system (palette, type, spacing, grid, tone of voice), not from repeating the same layout. See §3 for colour, §7 for composition and §13 for the patterns to avoid.

## 3. Brand colour system

The confirmed brand palette is Emerald, White and Tangerine, with Mint as a supporting colour (confirmed by the owner, 2026-12-26). Values are sampled from the official SHASTRA logo files (`../shastra/logo/`, copied to `public/assets/logos/`) and defined in `src/app/globals.css`. Do not change them or introduce replacement brand colours.

| Rank | Token | Colour | Value | Role |
|---|---|---|---|---|
| Primary | `--color-white` | White | `#FFFFFF` | Dominant foundation: page surfaces, content backgrounds, product presentation areas, text on dark grounds |
| Secondary | `--color-emerald` | Emerald | `#033D27` | Brand identity: hero and selected brand sections, strong contrast areas, navigation details, important headings, product environments, tonal lighting |
| Tertiary | `--color-tangerine` | Tangerine | `#FF9559` | Controlled accent: key highlights, selected calls to action, small details, focus states, carefully placed light |
| Support | `--color-mint` | Mint | `#ADDBB5` | Confirmed by the owner (2026-12-26). Supporting only: `--mint-tint` (16% into White) is the one supporting ground; `--mint-tile` (55%) for icon tiles and quiet marks; full Mint for small details |
| Support | `--soft-*` | Soft white | Emerald mixed into White (2.5–8%) | Hairline surfaces only (thumbnails, rules); not section grounds |

### Primary — White

White is the dominant visual foundation. The site should read as bright, clean and sophisticated.

- Use white for most page surfaces and content backgrounds.
- Present products on white or near-white grounds where the render allows; give them generous space.
- Use white for typography on emerald grounds.
- Let negative space do work. Empty white is a design choice, not a gap to fill.

### Secondary — Emerald

Emerald carries SHASTRA's identity. It must stay recognisable and visually important.

- Use it for the hero and a small number of selected brand sections, so that emerald moments feel deliberate.
- Use it for primary text and important headings on white (it is the darkest brand colour and the text colour of the system).
- Use it for navigation details, rules, technical linework and strong contrast areas.
- Use it for product environments and subtle tonal lighting: emerald-to-deeper-emerald gradients, emerald tints mixed toward white.

### Tertiary — Tangerine

Tangerine is used sparingly, so that it always means something.

- Important highlights and the single most important action in a view.
- Small details: a pulse in the heartbeat line, a marker, a key word.
- Focus indicators.
- Carefully placed warm light (rim light on the 3D model, a low glow), never large flat fills.
- If tangerine appears more than a few times in one viewport, it has stopped being an accent.

### Supporting — Mint

Mint supports; it never leads.

- `--mint-tint` is the single supporting ground: the hero's fall, Problem, Gateway and Customer value. One flat field per chapter, no edge effects.
- `--mint-tile` carries icon tiles and numbered marks, with emerald glyphs (10:1).
- Emerald on Mint is about 8:1. White and Tangerine on Mint (about 1.5:1 and 1.4:1) are never text.

### Supporting — Soft white

Soft whites give White its rhythm without adding a hue.

- They are Emerald mixed into White in OKLab: `--soft-50` (2.5%), `--soft-100` (5%), `--soft-200` (8%, the darkest allowed under secondary text).
- Use them as flat grounds or in the eased falls (`--ground-fall`, `--ground-handover`); never radial glows or blobs.
- The one emerald chapter (the close with the footer) is solid emerald with crisp edges; no white-to-emerald gradients. No other large solid-emerald sections (owner, 2026-12-26).

### Colour rules

- Preserve the exact official values above.
- Derived tints, shades and gradients are allowed only when mixed from the three official colours (e.g. `color-mix()` of emerald with white or black). Keep derived tokens in `globals.css`, not as one-off values in components.
- Do not introduce unrelated colours into the brand palette. Neutrals for text, borders and surfaces are derived from emerald and white.
- The colours should work together as one palette, not as three separate blocks. Transitions between white and emerald sections should feel composed (tonal steps, shared light), not like hard stripes.
- Vary the colour treatment between sections. Not every section should be white, and not every brand moment should be a full emerald block.
- Check contrast for every text/background combination (WCAG AA minimum: 4.5:1 for body text, 3:1 for large text and UI).
- Known pairings (see `globals.css`): Emerald on White passes comfortably; Tangerine on Emerald and Emerald on Tangerine are about 5.7:1; **Tangerine on White and White on Tangerine are about 2.2:1 — never use them for text.** On white, tangerine is decorative only, and tangerine buttons use emerald text.
- Do not use tangerine for large areas.

### CSS token names

```css
:root {
  --color-white: #ffffff;      /* Primary */
  --color-emerald: #033d27;    /* Secondary */
  --color-tangerine: #ff9559;  /* Tertiary */

  --color-text-primary: var(--color-emerald);
  --color-text-secondary: /* emerald mixed toward white, AA on white */;
  --color-surface: var(--color-white);
  --color-surface-muted: /* faint emerald tint of white */;
  --color-border: /* light emerald tint of white */;
}
```

### Applying the hierarchy

The page is white-led. Emerald is reserved for type, brand marks and one deliberate chapter: the close with the footer. The mint tint carries the supporting grounds (the hero's fall, Problem, Gateway, Customer value), alternating with white; tangerine marks the key action, the heartbeat and progress.

### Typography scale

Sections never set their own sizes; every heading uses a token from `globals.css`: `--text-display` (the hero headline), `--text-statement` (Problem and the close), `--text-h2` (every section headline), `--text-subhead` (a heading inside a section), `--text-figure` (one large numeral), `--text-h3`, `--text-lead`, `--text-body`, `--text-small`, `--text-label` (eyebrows and labels, with `--tracking-label`).

## 4. Typography

The type system uses **two families**, both self-hosted variable fonts:

- **Inter Tight** — display and headings. Tight, engineered, confident.
- **Inter** — body, labels and technical data.

Do not add further families. Technical character comes from weight, size, spacing and tabular figures, not from extra typefaces.

### Hierarchy

| Level | Intended use |
|---|---|
| Display | Main hero headline only |
| H1 | Primary page heading |
| H2 | Major section heading |
| H3 | Product and feature heading |
| Body large | Hero supporting copy and introductions |
| Body | Main explanatory content |
| Small | Labels, captions and technical metadata |

### Typography rules

- Use a clear hierarchy with a small, controlled set of weights (typically regular, medium and semibold). Avoid mixing many weights and styles in one view.
- Size headings to their role. Display size belongs to the hero; most section headings should be noticeably smaller. Do not make headings huge simply for visual impact.
- Keep body text readable and comfortably spaced, with comfortable line lengths (roughly 55–75 characters) on desktop and mobile.
- Avoid excessively thin text.
- Avoid uppercase for long sentences. Short uppercase labels with open letter-spacing are acceptable for technical metadata.
- Use short labels for technical callouts and tabular figures for numbers in specifications.
- Typography can carry composition: a strong heading set against open space, a technical caption aligned to an image edge, numbers set as data.

## 5. Layout and spacing

Use a consistent spacing system based on a 4px base unit.

- Keep content aligned to a consistent page grid.
- Use generous vertical spacing between major sections.
- Use consistent horizontal page padding.
- Give the tracker and gateway imagery enough space.
- Avoid overcrowded layouts.
- Use responsive container widths.
- Avoid arbitrary one-off spacing values.

### Layout direction

The website should use a mix of:

- Full-width hero compositions.
- Split text-and-product layouts, used where they fit rather than everywhere.
- Large product showcase sections.
- Technical specification grids.
- Scroll-driven storytelling.
- Clear closing call-to-action sections.

## 6. Shapes and surfaces

- Prefer clean, refined surfaces.
- Use restrained border radii consistently.
- Use subtle borders and hairline rules where they improve separation.
- Avoid excessive glassmorphism.
- Avoid unnecessary shadows.
- Avoid making every section a rounded card. Content can sit directly on the page, separated by space, rules and alignment.
- Product imagery should not be trapped in small cards when it deserves a large showcase.

## 7. Art direction and composition

This is what separates a bespoke product site from a generated one.

### Composition

- Give each section a single clear visual idea, and compose around it: what is the one thing the visitor should look at first?
- Use asymmetry where it helps: a product placed off-centre against open space, text anchored to one column of the grid, an image that bleeds off an edge.
- Use editorial composition: varied scale between image and text, captions and technical notes that relate to specific parts of an image, deliberate alignment lines shared across sections.
- Treat negative space as a material. Leave room around the product and around important statements.
- Vary rhythm: alternate dense technical moments (specifications, diagrams) with calm, spacious ones (a single product image, a single sentence).
- Maintain excellent proportions and alignment. Edges, baselines and image crops should line up with the grid.

### Product imagery

- Compose each render deliberately: crop, scale and position it for the story the section tells (a macro of the cap, the exploded view for construction, the tower for height and placement).
- Prefer a few large, well-composed images over many small ones.
- Light and colour around the product (emerald environments, a tangerine rim light, white space) should flatter the render, never compete with it.

### Section transitions

- Transitions between sections should feel intentional: a tonal shift from white to emerald, a product that carries across a boundary, a shared alignment line, a scroll-linked reveal.
- Avoid hard, unrelated stripes of colour stacked one after another.

### Variety within consistency

- Do not make every section look like it came from the same template. Different sections can use different structures (full-bleed image, offset split, technical grid, single statement, pinned story).
- Consistency comes from the palette, the two typefaces, the spacing scale, the grid, the line style and the voice.

## 8. Image and 3D direction

### Primary 3D asset

Use the actual model:

`../shastra/tracker.glb`

Do not replace it with a generated or unrelated tracker model.

### 3D presentation

- Give the tracker a prominent role in the hero or product showcase.
- Use controlled rotation and camera movement.
- Provide meaningful lighting that preserves product detail.
- Use exploded or cutaway imagery where it helps explain construction.
- Use technical labels only when their placement and meaning are accurate.
- Make the model responsive and performant.
- Provide a static image fallback for devices that cannot render the model smoothly.
- The static fallback is shown only when it is needed (no JavaScript, no WebGL, a load error or a load timeout). It must not appear briefly as a loading placeholder before the model on a normal load, and the render and the canvas must not be visible on top of each other. While the model initialises, keep the stage layout stable and reveal the model smoothly on its first rendered frame.

### Product image assets

Use the official product renders in `../shastra/`:

- Tracker images for tracker sections.
- Gateway images for gateway sections.
- Sub-gateway images only where the component is relevant.
- Official logos from `../shastra/logo/`.

Do not distort, recolour or inaccurately modify product renders.

## 9. Motion and interaction

Motion should feel smooth, controlled and purposeful.

Potential implementation tools:

- Lenis for smooth scrolling.
- GSAP and ScrollTrigger for scroll-linked storytelling.
- Motion for interface transitions and component-level interactions.
- Three.js / React Three Fiber / Drei for the 3D model.

### Motion rules

- Use smooth transitions, not excessive movement.
- Avoid scroll hijacking.
- Keep important text readable while animations run.
- Respect `prefers-reduced-motion`.
- Avoid continuous heavy animation on mobile.
- Do not block navigation while assets load.
- Provide a useful experience if JavaScript or WebGL is unavailable.
- Every animation should explain the product, guide attention or connect sections. Do not add animation only to make the page look impressive, and do not animate every element independently.

## 10. Responsive design

Design for:

- Large desktop.
- Laptop.
- Tablet.
- Mobile.

### Mobile rules

- Keep navigation simple.
- Make the main product visible without excessive scrolling.
- Stack split layouts cleanly.
- Keep text readable.
- Prevent horizontal overflow.
- Reduce 3D complexity where required.
- Make touch targets comfortable.
- Ensure animations do not make the page slow or difficult to use.
- Recompose for mobile rather than only shrinking the desktop layout: re-crop imagery and reconsider the order and scale of elements.

## 11. Accessibility

- Use semantic HTML.
- Maintain accessible colour contrast.
- Provide visible keyboard focus states.
- Use descriptive alternative text.
- Label interactive controls.
- Ensure keyboard access to navigation and controls.
- Do not communicate important information using colour alone.
- Respect reduced-motion preferences.
- Provide fallbacks for 3D content.

## 12. Content and product accuracy

Use `productinfo.md` and the SHASTRA pitch deck as product references. `productinfo.md` is the product-content source of truth for the website.

- Do not invent specifications.
- Do not claim targets are achieved results.
- Preserve technical qualifiers.
- Do not invent testimonials, certifications or customers.
- Keep product explanations concise and understandable.
- Distinguish the tracker, main gateway and mobile app clearly.
- Do not publish confidential content without approval.

## 13. Anti-patterns

### Generic AI-generated and template patterns

Do not reach for these by default. Each one is allowed only if it passes the decision test in §14 for a specific section:

- Generic SaaS hero layouts (centred headline, subheading, two buttons, screenshot below).
- Repeated rounded cards in every section.
- Identical two-column layouts throughout the website.
- Excessive pill badges and "tag" chips.
- Random gradient backgrounds, and gradients that are not mixed from the brand colours.
- Unnecessary glassmorphism.
- Excessive glowing borders, neon effects and outer glows.
- Decorative blobs and floating shapes without purpose.
- Huge headings used simply for visual impact.
- Repeated icon-and-text feature grids (three or four icons with a heading and a sentence each).
- Generic stock illustrations or stock IoT imagery instead of actual SHASTRA assets.
- Unnecessary floating UI elements (fake notifications, floating stat bubbles).
- Predictable section templates repeated down the page.
- Animations added only to make the page look impressive.

### Product and brand anti-patterns

Do not:

- Use an unrelated 3D tracker model.
- Add colours outside the brand direction.
- Use tangerine as a dominant colour or for text on white.
- Use animations that interfere with reading.
- Invent product features to fill empty sections.
- Use fabricated metrics or testimonials.
- Hide the actual product behind decorative effects.
- Sacrifice mobile performance for desktop-only 3D effects.
- Follow popular website trends because they are popular.

## 14. Design decision test

Before adding an effect, component, gradient, animation or decorative element, ask:

1. Does it improve the product story?
2. Does it improve clarity?
3. Does it strengthen the SHASTRA brand?
4. Does it have a genuine visual purpose in this specific section?

If the answer is no, do not add it. When in doubt, remove rather than add.

## 15. Definition of done

- Brand palette matches approved SHASTRA assets, with White primary, Emerald secondary and Tangerine tertiary.
- Product details match the source documentation.
- Real tracker model is used correctly.
- The 3D model appears without a static image flashing first; the fallback appears only when needed.
- Product renders are not distorted.
- Each section has its own composition; no section reads as a generic template.
- Layout works on desktop, tablet and mobile.
- Animations are smooth and purposeful.
- Reduced-motion support is present.
- Keyboard navigation and focus states work.
- No horizontal overflow.
- No fabricated claims or placeholder content presented as fact.
- 3D content has a fallback.
- Performance is checked before completion.
