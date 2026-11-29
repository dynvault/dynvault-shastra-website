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

Follow `DESIGN.md`.

The confirmed brand colours are:

- Emerald.
- White.
- Tangerine.

The website should feel premium, nature-inspired, technical and trustworthy.

Avoid generic SaaS templates and generic environmental website aesthetics.

## 5. Website experience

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

## 6. 3D product experience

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
- Reduce rendering cost on mobile devices.
- Clean up resources when components unmount.

Do not create fake product geometry to replace the actual tracker.

If the model contains details that cannot be reliably identified, do not label them without confirmation.

## 7. Animation and scrolling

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

## 8. Development principles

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

## 9. Asset handling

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

## 10. Responsive and performance requirements

- Desktop and mobile must both receive a complete experience.
- Avoid layout shifts.
- Optimise image delivery.
- Lazy-load below-the-fold media.
- Dynamically load heavy 3D components where suitable.
- Avoid unnecessary client-side JavaScript.
- Reduce 3D quality and effects on constrained devices.
- Keep the initial page load responsive.
- Respect reduced-motion preferences.

## 11. Accessibility

- Use semantic HTML.
- Use correct heading order.
- Add accessible labels.
- Provide keyboard navigation.
- Provide visible focus indicators.
- Use appropriate image alternative text.
- Maintain readable contrast.
- Respect reduced-motion preferences.
- Do not make critical content dependent on 3D or animation.

## 12. Content rules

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

## 13. Review checklist

Before considering a section complete:

- Does it communicate the intended message?
- Does it follow the SHASTRA brand system?
- Does it use the correct product asset?
- Is the product information accurate?
- Is the layout responsive?
- Are animations purposeful?
- Is the experience accessible?
- Is performance acceptable?
- Does the section work without WebGL?
- Are there any console errors?

## 14. Final principle

Build a website that makes the real SHASTRA product understandable and desirable.

The product should remain the hero. Design, animation and 3D should strengthen the story, never replace it.


