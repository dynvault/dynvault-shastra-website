---
name: shastra-product-website
description: >
  Design, build and review the SHASTRA product website.
  Use when creating website sections, designing product experiences,
  implementing 3D product showcases, animations, responsive layouts,
  or reviewing the SHASTRA website against its brand and product requirements.
---

# SHASTRA Product Website — Design Skill

## 1. When to use

Use this skill when:

- Building or modifying the SHASTRA website.
- Creating page layouts and reusable components.
- Designing the navigation and hero section.
- Presenting the tracker and gateway.
- Integrating the tracker GLB model.
- Creating scroll-driven product storytelling.
- Implementing animations and transitions.
- Reviewing visual consistency, accessibility and responsiveness.

## 2. Required project references

Before implementation, read:

1. `DESIGN.md`
2. `productinfo.md`
3. `CLAUDE.md`

For product visuals, inspect the original assets in:

`../shastra/`

For the actual tracker model:

`../shastra/tracker.glb`

Never assume an asset's content based only on its filename if its visual meaning is uncertain.

## 3. Product understanding

SHASTRA is a tree-protection system consisting of:

- Tracker installed in a tree trunk.
- Main gateway positioned approximately 35 feet up.
- Mobile app for monitoring trees and receiving alerts.

The website must explain the relationship between these components.

Use the product information document for all product-related content.

Do not invent features, specifications or claims.

## 4. Visual direction

Follow `DESIGN.md`. It is the full visual system; this section is the working summary.

The website should feel premium, nature-inspired, technical and trustworthy, and bespoke: designed by an experienced product design and creative direction team, never generated from a template.

Avoid generic SaaS templates and generic environmental website aesthetics.

### Colour hierarchy

The confirmed brand colours, in order of visual weight (exact values in `src/app/globals.css`, sampled from the official logos; never change them):

| Rank | Colour | Value | Use it for |
|---|---|---|---|
| Primary | White | `#FFFFFF` | The dominant foundation: page surfaces, content backgrounds, clean product presentation areas, text on emerald, open negative space |
| Secondary | Emerald | `#033D27` | Brand identity: hero and selected brand sections, strong contrast areas, navigation details, primary text and important headings, product environments, subtle tonal lighting |
| Tertiary | Tangerine | `#FF9559` | A controlled accent: key highlights, the selected call to action, small details, focus states, carefully placed warm light |

Rules:

- White dominates; the site should read as bright, clean and sophisticated.
- Emerald must remain recognisable and important, used deliberately rather than everywhere.
- Tangerine is rare. Never use it for large areas, and never for text on white or white text on tangerine (about 2.2:1 contrast).
- Derived tints, shades and gradients may only be mixed from the three official colours, and live as tokens in `globals.css`.
- The three colours should work together as one palette, not as three separate blocks. Vary the treatment between sections.
- Check contrast for every text/background pairing.
- The committed V2 site predates this hierarchy. Apply it section by section when sections are next revised, without a wholesale redesign.

### Typography

- Two families only: Inter Tight (display and headings) and Inter (body, labels, data). Do not add more.
- Clear hierarchy, few weights, comfortable line lengths.
- Display size is for the hero. Do not make headings huge for visual impact.

## 5. Design quality: bespoke, not generic

This is a core requirement, not a polish step.

### Do not use by default

These patterns make a site look AI-generated or template-built. Use one only if it passes the decision test below for a specific section:

- Generic SaaS hero layouts.
- Repeated rounded cards in every section.
- Identical two-column layouts throughout the website.
- Excessive pill badges.
- Random gradient backgrounds.
- Unnecessary glassmorphism.
- Excessive glowing borders.
- Decorative blobs and floating shapes without purpose.
- Huge headings simply for visual impact.
- Repeated icon-and-text feature grids.
- Generic stock illustrations.
- Unnecessary floating UI elements.
- Predictable section templates.
- Animations added only to make the page look impressive.

### Do instead

- Distinctive art direction, with one clear visual idea per section.
- Strong visual hierarchy: the visitor knows what to look at first.
- Intentional negative space.
- Sophisticated, restrained typography.
- Carefully composed product imagery: deliberate crop, scale and placement.
- Asymmetrical layouts where they help the story.
- Editorial composition: varied scale, captions tied to specific details, shared alignment lines.
- Excellent proportions and alignment to the grid.
- Refined use of colour and light, following the hierarchy above.
- Subtle, meaningful details.
- Purposeful transitions between sections.
- Visual variety within a consistent system. Consistency comes from palette, type, spacing, grid and voice, not from repeating one layout.

The real SHASTRA product must remain the centre of attention.

### Decision test

Before adding an effect, component, gradient or animation, ask:

1. Does it improve the product story?
2. Does it improve clarity?
3. Does it strengthen the SHASTRA brand?
4. Does it have a genuine visual purpose?

If not, do not add it. Do not follow popular trends because they are popular. The goal is not to look complicated; it is to look exceptionally well designed.

## 6. Website experience

Build a coherent product website with a clear narrative.

The visitor should understand:

1. What SHASTRA is.
2. What problem it addresses.
3. How the tracker works.
4. How the gateway communicates.
5. How the mobile app helps the owner.
6. What the product specifications are.
7. How the business model works, if approved for public display.
8. How to take the next step.

Possible sections should be chosen based on the pitch deck and owner requirements. Do not add sections just to increase page length.

## 7. 3D product experience

Use Three.js through React Three Fiber and Drei where appropriate.

Load the actual tracker model:

`../shastra/tracker.glb`

Requirements:

- Inspect the model before building its presentation.
- Confirm its scale, orientation and materials.
- Choose a suitable camera and lighting setup.
- Use controlled rotation and interaction.
- Avoid unnecessary model complexity.
- Support responsive rendering.
- Show a loading state.
- Handle loading errors.
- Provide a static image fallback.
- Show the fallback only when it is needed (no JavaScript, no WebGL, a load error or a timeout). It must never flash as a loading placeholder before the model, or sit on top of the canvas. Keep the stage stable while loading and reveal the model on its first rendered frame.
- Reduce rendering cost on mobile devices.
- Clean up resources when components unmount.

Do not create fake product geometry to replace the actual tracker.

If the model contains details that cannot be reliably identified, do not label them without confirmation.

## 8. Animation and scrolling

Use animation libraries selectively.

### Lenis

Use for smooth scrolling where it improves the experience.

Do not interfere with native browser navigation or accessibility.

### GSAP and ScrollTrigger

Use for:

- Scroll-based product reveals.
- Controlled tracker presentation.
- Section transitions.
- Technical storytelling.
- Carefully timed visual sequences.

Avoid excessive pinned sections and long scroll animations.

### Motion

Use for:

- Navigation transitions.
- Buttons and hover states.
- Small interface transitions.
- Component entrance and exit effects.

Do not animate every element independently.

## 9. Development principles

- Use Next.js with TypeScript.
- Prefer reusable, focused components.
- Keep components small and understandable.
- Separate layout, content and 3D presentation.
- Avoid unnecessary abstractions.
- Avoid oversized components.
- Keep configuration centralised.
- Use clear names.
- Avoid duplicated styling.
- Keep dependencies justified.
- Do not add packages without a clear reason.

Use the existing project conventions when they are already established.

## 10. Asset handling

Original assets remain in `../shastra/`.

The website should use a curated set of assets copied into its own `public/` directory when required for browser delivery.

Suggested organisation:

```text
public/
  assets/
    logos/
    tracker/
    gateway/
    subgateway/
    images/
    models/
```

Copy only assets that the website actually uses.

Keep the original files untouched.

Do not copy every available logo variation. Select the correct approved version for each background and use case.

Prefer SVG or suitable high-resolution PNG logos where appropriate.

## 11. Responsive and performance requirements

- Desktop and mobile must both receive a complete experience.
- Avoid layout shifts.
- Optimise image delivery.
- Lazy-load below-the-fold media.
- Dynamically load heavy 3D components where suitable.
- Avoid unnecessary client-side JavaScript.
- Reduce 3D quality and effects on constrained devices.
- Keep the initial page load responsive.
- Respect reduced-motion preferences.

## 12. Accessibility

- Use semantic HTML.
- Use correct heading order.
- Add accessible labels.
- Provide keyboard navigation.
- Provide visible focus indicators.
- Use appropriate image alternative text.
- Maintain readable contrast.
- Respect reduced-motion preferences.
- Do not make critical content dependent on 3D or animation.

## 13. Content rules

Use `productinfo.md` as the product-content reference.

Never:

- Invent product specifications.
- Present target values as achieved results.
- Invent customer names or testimonials.
- Invent certifications.
- Claim integrations that are not documented.
- Turn estimates into guaranteed results.
- Present unapproved commercial terms as current offers.

When information is missing, ask the owner or omit the claim.

## 14. Review checklist

Before considering a section complete:

- Does it communicate the intended message?
- Does it follow the SHASTRA brand system, with White primary, Emerald secondary and Tangerine tertiary?
- Does it have its own composition, or does it look like a generic template or AI-generated section?
- Does every effect, gradient and animation pass the decision test?
- Does it use the correct product asset?
- Is the product information accurate?
- Is the layout responsive?
- Are animations purposeful?
- Is the experience accessible?
- Is performance acceptable?
- Does the section work without WebGL?
- Are there any console errors?

## 15. Final principle

Build a website that makes the real SHASTRA product understandable and desirable.

The product should remain the hero. Design, animation and 3D should strengthen the story, never replace it.


