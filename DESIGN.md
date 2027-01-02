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

The site uses the Dynvault brand palette, exactly as the Dynvault website does (owner's decision, 2027-01-02). It replaced the earlier cornflower set. Source: `dynvault-assets/DYNVAULT_Colour_Palette_Complete.pdf`. Values are tokens in `src/app/globals.css` and match `dynvault-website/app/globals.css`; change both together.

| Token | Colour | Value | Role |
| --- | --- | --- | --- |
| `--color-white` | White | `#FFFFFF` | Dominant foundation: most surfaces |
| `--color-ink` | Ink | `#1E1F2B` | All type on light grounds, the key action |
| `--color-cornflower` | Cornflower | `#4E8AF7` | The accent: arrow keys, markers, active states, focus rings, signals |
| `--color-onyx`, `--color-midnight`, `--color-footer` | Onyx, Midnight, Footer | `#1E2124`, `#20262F`, `#202426` | Dark chapters, the menu, the close |
| `--lavender` | Lavender mist | `#F0EEFF` | The one supporting ground |
| `--color-graphite` | Graphite | `#636363` | Secondary type on light grounds |
| `--color-ash` | Ash grey | `#B9B9B9` | Secondary type on dark grounds |
| `--color-rules` | Rules | `#AAAAAA` | Lines and borders |
| `--color-pale-blue`, `--color-periwinkle`, `--color-light-cornflower`, `--color-deep-blue` | Gradient blues | `#B9CEFF`, `#9DBBFF`, `#7FA6FA`, `#2F5FC4` | Blue grounds, gradients and light |
| `--color-deepest` | Deepest | `#0E0F12` | The menu bar, shadows |
| `--color-dark-border` | Dark border | `#494A4B` | Light on the phone frame |

### Colour rules

- The hero and Customer value are pale blue. The closing Dynvault panel is white with the ink mark. Problem, App and the close are dark, with a deep-blue glow (`--ink-ground`). The rest is white or lavender.
- The menu is Dynvault's floating bar, solid Deepest with white links, the same over every chapter.
- Type is Host Grotesk, Dynvault's typeface, at weight 500; headings are one solid colour.
- The key action is an ink body with a cornflower key, as on the Dynvault site. On dark grounds its body is white.
- Cornflower on White is 3.3 : 1: never small text, and no white text on cornflower. Ink on Cornflower is 4.9 : 1.
- Tints and gradients are mixed only from these colours, with eased stops so no band shows.
- Product renders, trees, photographs and the app's real screens keep their natural colours.
- Logo files: `shastra-horizontal-ink.svg`, `shastra-mark-ink.svg` and `shastra-mark-cornflower.svg` are the official artwork in theme colours. The originals stay in `public/assets/logos`.

## 4. Typography

The type system uses **two families**, both self-hosted variable fonts:

- **Host Grotesk**, the Dynvault website's typeface, for everything: weight 500 for headings, 400 for body text.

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
- Light and colour around the product (a pale-blue ground, a cornflower rim light, white space) should flatter the render, never compete with it.

### Section transitions

- Transitions between sections should feel intentional: a tonal shift from white to ink, a product that carries across a boundary, a shared alignment line, a scroll-linked reveal.
- Avoid hard, unrelated stripes of colour stacked one after another.

### Variety within consistency

- Do not make every section look like it came from the same template. Different sections can use different structures (full-bleed image, offset split, technical grid, single statement, pinned story).
- Consistency comes from the palette, the typeface, the spacing scale, the grid, the line style and the voice.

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
- Use cornflower for small text on white.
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

- The palette matches §3, the Dynvault theme.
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
