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

The website should communicate the physical product clearly. Product imagery and the real tracker model should be central to the experience.

## 2. Design principles

### Product before decoration

Show the real tracker, gateway and their relationship. Decorative effects must never obscure the product.

### Clarity before complexity

Visitors should quickly understand what SHASTRA does, how it works and why it matters.

### Premium restraint

Use generous whitespace, deliberate typography, carefully composed sections and subtle visual details.

### Nature meets engineering

Combine natural visual cues with precise technical layouts. Avoid excessive leaves, gradients, generic forest imagery and cliché sustainability illustrations.

### Motion with purpose

Use motion to explain product details, guide attention and create continuity between sections. Never animate only for decoration.

## 3. Brand colour system

The confirmed brand palette consists of three colours:

| Token | Colour | Primary role |
|---|---|---|
| `--color-emerald` | Emerald | Primary brand colour, strong backgrounds and key actions |
| `--color-white` | White | Main light surfaces and contrast |
| `--color-tangerine` | Tangerine | Accent, highlights and selected calls to action |

### Colour rules

- Emerald is the primary brand colour.
- White provides breathing room and contrast.
- Tangerine is an accent, not a competing primary colour.
- Do not introduce unrelated colours into the brand palette.
- Neutral shades may be derived carefully for text, borders and surfaces when needed for readability.
- Sample exact brand values from approved SHASTRA logo assets. Do not guess hex codes.
- Check contrast for every text/background combination.
- Do not use tangerine for large areas if it weakens readability.

### Suggested CSS token names

Use these names in the implementation. Replace the placeholder values with sampled official brand values before final styling.

```css
:root {
  --color-emerald: /* sample approved SHASTRA asset */;
  --color-white: #FFFFFF;
  --color-tangerine: /* sample approved SHASTRA asset */;

  --color-text-primary: /* accessible dark neutral */;
  --color-text-secondary: /* accessible muted neutral */;
  --color-surface: #FFFFFF;
  --color-surface-muted: /* subtle neutral */;
  --color-border: /* subtle neutral */;
}
```

Do not ship unresolved placeholder values.

## 4. Typography

Use a modern, premium sans-serif type system.

Typography should feel confident and technical without becoming overly futuristic.

### Hierarchy

| Level | Intended use |
|---|---|
| Display | Main hero headline |
| H1 | Primary page heading |
| H2 | Major section heading |
| H3 | Product and feature heading |
| Body large | Hero supporting copy and introductions |
| Body | Main explanatory content |
| Small | Labels, captions and technical metadata |

### Typography rules

- Use a clear hierarchy with controlled font weights.
- Keep body text readable and comfortably spaced.
- Avoid excessively thin text.
- Avoid using uppercase for long sentences.
- Use short labels for technical callouts.
- Do not use oversized headings in every section.
- Keep line lengths comfortable on desktop and mobile.

The final font family should be selected during implementation and used consistently.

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
- Split text-and-product layouts.
- Large product showcase sections.
- Technical specification grids.
- Scroll-driven storytelling.
- Clear closing call-to-action sections.

## 6. Shapes and surfaces

- Prefer clean, refined surfaces.
- Use restrained border radii consistently.
- Use subtle borders where they improve separation.
- Avoid excessive glassmorphism.
- Avoid unnecessary shadows.
- Avoid making every section a rounded card.
- Product imagery should not be trapped in small cards when it deserves a large showcase.

## 7. Image and 3D direction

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

### Product image assets

Use the official product renders in `../shastra/`:

- Tracker images for tracker sections.
- Gateway images for gateway sections.
- Sub-gateway images only where the component is relevant.
- Official logos from `../shastra/logo/`.

Do not distort, recolour or inaccurately modify product renders.

## 8. Motion and interaction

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

## 9. Responsive design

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

## 10. Accessibility

- Use semantic HTML.
- Maintain accessible colour contrast.
- Provide visible keyboard focus states.
- Use descriptive alternative text.
- Label interactive controls.
- Ensure keyboard access to navigation and controls.
- Do not communicate important information using colour alone.
- Respect reduced-motion preferences.
- Provide fallbacks for 3D content.

## 11. Content and product accuracy

Use `productinfo.md` and the SHASTRA pitch deck as product references.

- Do not invent specifications.
- Do not claim targets are achieved results.
- Preserve technical qualifiers.
- Do not invent testimonials, certifications or customers.
- Keep product explanations concise and understandable.
- Distinguish the tracker, main gateway and mobile app clearly.
- Do not publish confidential content without approval.

## 12. Anti-patterns

Do not:

- Use generic stock IoT illustrations instead of actual SHASTRA assets.
- Use an unrelated 3D tracker model.
- Add random gradients or colours outside the brand direction.
- Fill every section with cards.
- Add excessive glowing effects or neon styling.
- Use animations that interfere with reading.
- Invent product features to fill empty sections.
- Use fabricated metrics or testimonials.
- hide the actual product behind decorative effects.
- Sacrifice mobile performance for desktop-only 3D effects.

## 13. Definition of done

- Brand palette matches approved SHASTRA assets.
- Product details match the source documentation.
- Real tracker model is used correctly.
- Product renders are not distorted.
- Layout works on desktop, tablet and mobile.
- Animations are smooth and purposeful.
- Reduced-motion support is present.
- Keyboard navigation and focus states work.
- No horizontal overflow.
- No fabricated claims or placeholder content presented as fact.
- 3D content has a fallback.
- Performance is checked before completion.


