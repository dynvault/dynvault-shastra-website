import { expect, test, type Page } from "@playwright/test";
import { jumpTo, screenPath, scrollBy, settle, watchProblems } from "./helpers";

const STAGE = "[data-install-stage]";

const progressOf = async (page: Page) => Number((await page.locator(STAGE).getAttribute("data-progress")) ?? "NaN");

/** Absolute page offset where the installation pin starts. */
const pinStart = (page: Page) =>
  page.evaluate((selector) => {
    const stage = document.querySelector<HTMLElement>(selector)!;
    // When pinned, GSAP wraps the stage in a spacer that keeps its place in the flow.
    const anchor = stage.parentElement?.classList.contains("pin-spacer") ? stage.parentElement : stage;
    return anchor.getBoundingClientRect().top + window.scrollY;
  }, STAGE);

test.describe("tracker installation", () => {
  test("screws in with the scroll and reverses exactly", async ({ page }, testInfo) => {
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
    expect(await progressOf(page)).toBeLessThan(0.01);
    await page.screenshot({ path: screenPath(testInfo, "install-01-start") });

    // Scroll down slowly through the whole sequence, as a visitor would: a
    // wheel notch-sized step on desktop, a short finger drag on touch.
    const step = testInfo.project.use.hasTouch ? 240 : 160;
    const forward: number[] = [];
    const shots = [
      { at: 0.27, name: "install-02-aligned" },
      { at: 0.55, name: "install-03-screwing" },
      { at: 0.8, name: "install-04-almost" },
    ];
    for (let i = 0; i < 80 && (forward.at(-1) ?? 0) < 0.999; i++) {
      await scrollBy(page, testInfo, step);
      await settle(page, 200);
      const progress = await progressOf(page);
      forward.push(progress);
      const due = shots.find((shot) => !("taken" in shot) && progress >= shot.at);
      if (due) {
        await page.screenshot({ path: screenPath(testInfo, due.name) });
        Object.assign(due, { taken: true });
      }
    }
    expect(forward.at(-1)).toBeGreaterThanOrEqual(0.999);
    // Never steps backwards while scrolling down.
    for (let i = 1; i < forward.length; i++) expect(forward[i]).toBeGreaterThanOrEqual(forward[i - 1] - 0.002);
    // Advances gradually: no single scroll step jumps through a large part of the sequence.
    for (let i = 1; i < forward.length; i++) expect(forward[i] - forward[i - 1]).toBeLessThan(0.25);
    await page.screenshot({ path: screenPath(testInfo, "install-05-installed") });

    // Scroll back up: the tracker comes back out, all the way to the start.
    const reverse: number[] = [];
    let reverseShot = false;
    for (let i = 0; i < 80 && (reverse.at(-1) ?? 1) > 0.001; i++) {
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
    await page.locator(STAGE).screenshot({ path: screenPath(testInfo, "install-reduced-motion") });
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
