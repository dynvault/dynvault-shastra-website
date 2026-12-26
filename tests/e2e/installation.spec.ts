import { expect, test, type Page } from "@playwright/test";
import { jumpTo, screenPath, scrollBy, settle, watchProblems } from "./helpers";

const STAGE = "[data-install-stage]";

const progressOf = async (page: Page) => Number((await page.locator(STAGE).getAttribute("data-progress")) ?? "NaN");
/** 1 = the opening view of the whole tree, 0 = the close-up on the trunk. */
const overviewOf = async (page: Page) => Number((await page.locator(STAGE).getAttribute("data-overview")) ?? "NaN");

/** Absolute page offset where the installation pin starts. */
const pinStart = (page: Page) =>
  page.evaluate((selector) => {
    const stage = document.querySelector<HTMLElement>(selector)!;
    // When pinned, GSAP wraps the stage in a spacer that keeps its place in the flow.
    const anchor = stage.parentElement?.classList.contains("pin-spacer") ? stage.parentElement : stage;
    return anchor.getBoundingClientRect().top + window.scrollY;
  }, STAGE);

/** The 3D experience (and its pinned stories) starts at this width (src/lib/experience.ts). */
const IMMERSIVE_WIDTH = 960;

test.describe("tracker installation", () => {
  test.beforeEach(({ page }, testInfo) => {
    const narrow = page.viewportSize()!.width < IMMERSIVE_WIDTH;
    const staticTest = testInfo.title.startsWith("narrow") || testInfo.title.startsWith("without WebGL");
    test.skip(narrow && !staticTest, "narrow screens show stills, without 3D");
    test.skip(!narrow && testInfo.title.startsWith("narrow"), "wide screens show the 3D scene");
  });

  test("opens on the whole tree, screws in with the scroll and reverses exactly", async ({ page }, testInfo) => {
    // Real finger drags through the pinned sequence are slow under software
    // WebGL on touch emulation.
    test.setTimeout(900_000);
    const problems = watchProblems(page);
    await page.goto("/");
    await settle(page);

    // Approach the section so the scene mounts and loads.
    const start = await pinStart(page);
    await jumpTo(page, Math.max(0, start - page.viewportSize()!.height));
    await expect(page.locator(`${STAGE} [data-state]`)).toHaveAttribute("data-state", "model", { timeout: 60_000 });

    await jumpTo(page, await pinStart(page));
    expect(await overviewOf(page)).toBeGreaterThan(0.99);
    expect(await progressOf(page)).toBeLessThan(0.01);
    await page.screenshot({ path: screenPath(testInfo, "install-00-whole-tree") });

    // Scroll down slowly through the whole sequence, as a visitor would: a
    // wheel notch-sized step on desktop, a short finger drag on touch.
    const step = testInfo.project.use.hasTouch ? 240 : 160;
    const forward: number[] = [];
    const opening: number[] = [];
    let closeUpShot = false;
    const shots = [
      { at: 0.27, name: "install-02-aligned" },
      { at: 0.55, name: "install-03-screwing" },
      { at: 0.8, name: "install-04-almost" },
    ];
    for (let i = 0; i < 80 && (forward.at(-1) ?? 0) < 0.999; i++) {
      await scrollBy(page, testInfo, step);
      await settle(page, 200);
      const progress = await progressOf(page);
      const overview = await overviewOf(page);
      forward.push(progress);
      opening.push(overview);
      // The view is on the trunk before the installation begins.
      if (progress > 0.001) expect(overview).toBeLessThan(0.001);
      if (!closeUpShot && overview < 0.001) {
        await page.screenshot({ path: screenPath(testInfo, "install-01-start") });
        closeUpShot = true;
      }
      const due = shots.find((shot) => !("taken" in shot) && progress >= shot.at);
      if (due) {
        await page.screenshot({ path: screenPath(testInfo, due.name) });
        Object.assign(due, { taken: true });
      }
    }
    expect(forward.at(-1)).toBeGreaterThanOrEqual(0.999);
    // The opening moves in steadily, never back out, while scrolling down.
    for (let i = 1; i < opening.length; i++) expect(opening[i]).toBeLessThanOrEqual(opening[i - 1] + 0.002);
    // Never steps backwards while scrolling down.
    for (let i = 1; i < forward.length; i++) expect(forward[i]).toBeGreaterThanOrEqual(forward[i - 1] - 0.002);
    // Advances gradually: no single scroll step jumps through a large part of the sequence.
    for (let i = 1; i < forward.length; i++) expect(forward[i] - forward[i - 1]).toBeLessThan(0.25);
    await page.screenshot({ path: screenPath(testInfo, "install-05-installed") });

    // Scroll back up: the tracker comes back out, all the way to the start,
    // and the view pulls back out to the whole tree.
    const reverse: number[] = [];
    let reverseShot = false;
    for (let i = 0; i < 100 && ((reverse.at(-1) ?? 1) > 0.001 || (await overviewOf(page)) < 0.999); i++) {
      await scrollBy(page, testInfo, -step);
      await settle(page, 200);
      const progress = await progressOf(page);
      reverse.push(progress);
      if (!reverseShot && progress <= 0.55) {
        await page.screenshot({ path: screenPath(testInfo, "install-06-reverse-screwing") });
        reverseShot = true;
      }
    }
    expect(reverse.at(-1)).toBeLessThanOrEqual(0.001);
    expect(await overviewOf(page)).toBeGreaterThanOrEqual(0.999);
    for (let i = 1; i < reverse.length; i++) expect(reverse[i]).toBeLessThanOrEqual(reverse[i - 1] + 0.002);
    await page.screenshot({ path: screenPath(testInfo, "install-07-reversed") });

    expect(problems).toEqual([]);
  });

  test("reduced motion shows the installed tracker without pinning", async ({ page }, testInfo) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    const problems = watchProblems(page);
    await page.goto("/");
    await page.locator("#solution").scrollIntoViewIfNeeded();
    await settle(page);
    await expect(page.locator(`${STAGE} [data-state]`)).toHaveAttribute("data-state", "model", { timeout: 60_000 });
    expect(await page.locator(STAGE).evaluate((stage) => stage.parentElement?.classList.contains("pin-spacer"))).toBe(false);
    expect(await progressOf(page)).toBe(1);
    expect(await overviewOf(page)).toBe(0);
    await page.locator(STAGE).screenshot({ path: screenPath(testInfo, "install-reduced-motion") });
    expect(problems).toEqual([]);
  });

  test("narrow screens: no 3D download, no WebGL, the stills in the flow", async ({ page }, testInfo) => {
    const problems = watchProblems(page);
    const models: string[] = [];
    page.on("request", (request) => {
      if (/\.glb(\?|$)/.test(request.url())) models.push(request.url());
    });
    await page.addInitScript(() => {
      const original = HTMLCanvasElement.prototype.getContext;
      (window as unknown as { webglContexts: number }).webglContexts = 0;
      HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, type: string, ...rest: unknown[]) {
        if (type.startsWith("webgl")) (window as unknown as { webglContexts: number }).webglContexts++;
        return (original as (...args: unknown[]) => unknown).call(this, type, ...rest);
      } as typeof original;
    });
    await page.goto("/");
    await settle(page);

    // The hero's product render is shown from the start; nothing is pinned.
    await expect(page.locator("#top [data-state]")).toHaveAttribute("data-state", "fallback");
    expect(await page.locator(".pin-spacer").count()).toBe(0);

    // The Solution stills load as the visitor reaches them.
    const stills = page.locator(`${STAGE} figure img`);
    await expect(stills).toHaveCount(3);
    for (let i = 0; i < 3; i++) {
      await stills.nth(i).scrollIntoViewIfNeeded();
      await expect.poll(() => stills.nth(i).evaluate((image: HTMLImageElement) => image.complete && image.naturalWidth > 0)).toBe(true);
    }
    await page.locator(STAGE).screenshot({ path: screenPath(testInfo, "install-narrow-stills") });

    // Down the whole page: still no model, no 3D scene, no WebGL context.
    await jumpTo(page, await page.evaluate(() => document.documentElement.scrollHeight));
    await settle(page);
    expect(models).toEqual([]);
    expect(await page.locator("canvas").count()).toBe(0);
    expect(await page.evaluate(() => (window as unknown as { webglContexts: number }).webglContexts)).toBe(0);
    expect(problems).toEqual([]);
  });

  test("without WebGL the official renders stand in", async ({ page }, testInfo) => {
    // Simulate a browser that cannot create a WebGL context.
    await page.addInitScript(() => {
      const original = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, type: string, ...rest: unknown[]) {
        if (type.startsWith("webgl")) return null;
        return (original as (...args: unknown[]) => unknown).call(this, type, ...rest);
      } as typeof original;
    });
    const problems = watchProblems(page);
    await page.goto("/");
    await expect(page.locator("#top [data-state]")).toHaveAttribute("data-state", "fallback");
    await page.locator("#solution").scrollIntoViewIfNeeded();
    await expect(page.locator(`${STAGE} [data-state]`)).toHaveAttribute("data-state", "fallback");
    await settle(page);
    await page.screenshot({ path: screenPath(testInfo, "install-no-webgl") });
    expect(problems).toEqual([]);
  });
});
