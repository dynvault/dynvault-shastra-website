# SHASTRA Product Website — Project Instructions

## 1. Project objective

Build a premium, modern and interactive product website for SHASTRA, a tree-protection system by DynVault Pvt Ltd.

The website should communicate the product clearly through strong visual storytelling, actual product imagery, interactive 3D and carefully designed animations.

The project is located inside:

`~/Documents/dynvault/productWebsite`

## 2. Critical project rules

- Work only inside `productWebsite/`.
- Do not modify `../app/` or `../backend/`.
- Do not modify original files inside `../shastra/`.
- You may read and inspect files inside `../shastra/`.
- Copy only the required assets into this website's `public/` directory.
- Do not delete or rename original assets.
- Do not create or modify unrelated projects.
- Ask before making changes outside the website project.

## 3. Required reading

Before implementation, read these files:

1. `DESIGN.md`
2. `SKILL.md`
3. `productinfo.md`

The original source material is in:

`../shastra/`

Important references:

- `../shastra/SHASTRA_Pitch_Deck.pdf`
- `../shastra/tracker.glb`
- `../shastra/logo/`
- Tracker, gateway and sub-gateway product renders.

## 4. Product source of truth

The SHASTRA pitch deck is the primary source for the product information it contains.

`productinfo.md` is the structured product reference derived from that deck.

Do not invent:

- Product capabilities.
- Technical specifications.
- Sensor behaviour.
- Network capabilities.
- Certifications.
- Customer deployments.
- Customer testimonials.
- Performance results.
- Commercial guarantees.

Preserve the difference between a target, an estimate, a proposal and an achieved result.

If product information is missing or unclear, ask the owner instead of guessing.

The pitch deck is marked confidential. Do not automatically publish every internal detail or commercial figure. Ask for approval before exposing confidential material.

## 5. Brand identity

The site uses the Dynvault website's colour theme (owner's decision, 2027-01-02): White, Ink `#1E1F2B`, Cornflower `#4E8AF7`, Onyx `#1E2124`, Midnight `#20262F`, Lavender mist `#F0EEFF`, Graphite `#636363`, Ash `#B9B9B9` and the gradient blues.

Follow `DESIGN.md` for the visual system.

Use official logo assets from `../shastra/logo/`.

Do not use the unrelated ChatGPT colour palette or design language.

Do not invent other colour values; they are listed in `DESIGN.md` §3.

## 6. Main product assets

### Tracker

Primary model:

`../shastra/tracker.glb`

Available tracker renders include:

- `T1_Tracker_Hero_4K.png`
- `T3_Tracker_Side_Elevation_4K.png`
- `T4_Tracker_Cap_Top_4K.png`
- `T5_Tracker_Tip_Thread_4K.png`
- `T6_Tracker_Exploded_4K.png`
- `T7_Tracker_Cutaway_Inside_4K.png`
- `T8_Tracker_Cap_Antenna_Macro_4K.png`

### Gateway

Available renders include:

- `G1_Tower_Hero_4K.png`
- `G2_Tower_Top_View_4K.png`
- `G3_Tower_Elevation_4K.png`
- `G4_Gateway_Box_4K.png`
- `G5_Solar_Antenna_Head_4K.png`
- `G6_Base_MidBox_4K.png`
- `G7_CCTV_Camera_4K.png`
- `G8_Gateway_Box_Close_4K.png`
- `G9_Below_Box_Lamp_4K.png`
- `G10_Warning_Sign_4K.png`
- `G11_Base_Plinth_4K.png`
- `G12_Head_Low_Angle_4K.png`

### Sub-gateway

- `S1_SubGateway_Hero_4K.png`
- `S2_SubGateway_Rear_Keyholes_4K.png`
- `S3_SubGateway_Side_Profile_4K.png`
- `S4_SubGateway_Front_Elevation_4K.png`
- `S5_SubGateway_Solar_Antenna_4K.png`

Inspect assets before selecting them. Do not assume that every available render belongs on the website.

## 7. Technology direction

Preferred stack:

- Next.js
- TypeScript
- React
- Three.js
- React Three Fiber
- Drei
- GSAP
- ScrollTrigger
- Motion
- Lenis

These are preferred tools, not a requirement to install every package immediately.

First inspect the existing project and dependencies. Reuse what is already installed when appropriate.

Avoid unnecessary dependencies and overengineering.

## 8. Code quality

- Use clean, production-quality TypeScript.
- Prefer small reusable components.
- Keep components focused.
- Separate 3D components from ordinary UI.
- Keep data and content organised.
- Avoid duplicated logic.
- Avoid unnecessary global state.
- Avoid overly complex abstractions.
- Keep naming consistent.
- Handle loading and error states.
- Avoid suppressing TypeScript errors without a valid reason.

## 9. 3D implementation

Use the actual `tracker.glb` model.

Before building the final experience:

1. Inspect the model.
2. Confirm its orientation and scale.
3. Understand its visible geometry and materials.
4. Test loading it in the application.
5. Configure camera and lighting.
6. Test on desktop and mobile.
7. Add a fallback image.

Do not fabricate model details or label unidentified components.

Keep 3D performance under control. Do not let the model prevent the rest of the page from loading.

## 10. Animation requirements

Use Lenis, GSAP/ScrollTrigger and Motion only where they improve the experience.

Animations should:

- Feel smooth and intentional.
- Explain the product or guide the visitor.
- Avoid distracting from important text.
- Avoid unnecessary scroll hijacking.
- Support reduced-motion preferences.
- Work responsively.

Do not make the whole website dependent on animation.

## 11. Suggested website organisation

Use this as the intended direction, not a requirement to create every section immediately:

- Navigation.
- Hero.
- Problem.
- SHASTRA solution.
- How it works.
- Tracker showcase.
- Gateway showcase.
- Mobile app.
- Technical specifications.
- Customer value.
- Business model, subject to approval.
- Contact or call to action.
- Footer.

Use the pitch deck to determine what content belongs in each section.

Do not add unsupported claims just to fill a section.

## 12. Suggested asset organisation

Copy selected original assets into:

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

Do not copy assets unnecessarily.

Do not change the original files in `../shastra/`.

## 13. Development workflow

Work in small, reviewable steps.

### Before coding

1. Inspect the current project structure.
2. Read the required reference documents.
3. Check the existing package configuration.
4. Identify which assets are needed.
5. Present the proposed implementation plan.

### During coding

1. Implement the structure.
2. Build reusable components.
3. Integrate the product assets.
4. Implement 3D and animation carefully.
5. Test responsive layouts.
6. Fix errors before moving on.

### After implementation

1. Run the available lint checks.
2. Run TypeScript checks.
3. Run the production build.
4. Check browser console errors.
5. Test desktop and mobile.
6. Review accessibility and performance.

Do not claim a check passed unless it was actually run.

## 14. Important boundaries

- Do not modify the Go backend.
- Do not modify the existing application in `../app/`.
- Do not change the original SHASTRA assets.
- Do not introduce an unrelated design system.
- Do not invent product information.
- Do not publish confidential information without approval.

## 15. Completion standard

The final website should:

- Look and feel like SHASTRA.
- Use the palette in `DESIGN.md` §3.
- Present the actual tracker and gateway.
- Explain the product accurately.
- Have polished responsive layouts.
- Include purposeful motion and 3D.
- Remain usable without WebGL.
- Be accessible and performant.
- Build successfully.
- Contain no fabricated product claims.

**Primary goal:** Make visitors understand SHASTRA, trust the product and know what action to take next.


