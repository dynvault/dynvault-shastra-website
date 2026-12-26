import { expect, test, type Page } from "@playwright/test";
import { jumpTo, screenPath, settle, watchProblems } from "./helpers";

/** The 3D experience (and its pinned stories) starts at this width (src/lib/experience.ts). */
const IMMERSIVE_WIDTH = 960;

const CALLOUTS = "[data-callouts]";

/** The label currently brought forward, if any. */
const focusedLabel = (page: Page) =>
  page.evaluate((selector) => document.querySelector(`${selector} [data-focused] [data-tag]`)?.textContent ?? null, CALLOUTS);

/** On-screen centre of each part's callout dot (its anchor on the part's silhouette). */
const dots = (page: Page) =>
  page.evaluate(
    (selector) =>
      Object.fromEntries(
        [...document.querySelectorAll(`${selector} li`)].map((item) => {
          const rect = item.children[0].getBoundingClientRect();
          return [item.querySelector("[data-tag]")!.textContent!, { x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 }];
        }),
      ),
    CALLOUTS,
  );

test.describe("exploded tracker inspection", () => {
  test.beforeEach(({ page }, testInfo) => {
    test.skip(page.viewportSize()!.width < IMMERSIVE_WIDTH, "narrow screens show the official renders, without 3D");
    test.skip(Boolean(testInfo.project.use.hasTouch), "the wide projects use a mouse");
  });

  test("hover names one part, dragging turns the tracker without scrolling", async ({ page }, testInfo) => {
    test.setTimeout(300_000);
    const problems = watchProblems(page);
    await page.goto("/");
    await settle(page);
    await expect(page.locator("#top [data-state]").first()).toHaveAttribute("data-state", "model", { timeout: 60_000 });

    // Into the exploded view: the hero pin runs 240% of the screen height and
    // the labels are all in from about 190% (HeroStory's timeline).
    const height = page.viewportSize()!.height;
    await jumpTo(page, Math.round(height * 1.9));
    await expect(page.locator(`${CALLOUTS} li`).first()).toBeVisible();
    // The parts ease into place frame by frame (slowly under software WebGL):
    // wait until they hold still before pointing at one.
    await expect
      .poll(
        async () => {
          const first = (await dots(page))["Threaded body"];
          await page.waitForTimeout(400);
          const second = (await dots(page))["Threaded body"];
          return Math.hypot(second.x - first.x, second.y - first.y);
        },
        { timeout: 60_000 },
      )
      .toBeLessThan(2);

    // Point at the middle of the threaded body: its dot marks the top edge
    // and the battery's dot (beside it) the bottom edge of the pair, so the
    // midpoint sits on the body at any viewport size. Only its label comes forward.
    // Generous timeout: software WebGL under parallel workers renders slowly.
    await expect
      .poll(
        async () => {
          const { "Threaded body": body, Battery: battery } = await dots(page);
          await page.mouse.move(body.x, (body.y + battery.y) / 2);
          return focusedLabel(page);
        },
        { timeout: 60_000, intervals: [250, 500, 1000] },
      )
      .toBe("Threaded body");
    await expect(page.locator(CALLOUTS)).toHaveAttribute("data-focus", "");
    await page.screenshot({ path: screenPath(testInfo, "inspect-01-hover") });

    // Away from the parts: the highlight and the emphasis go.
    await page.mouse.move(page.viewportSize()!.width / 2, 120);
    await expect.poll(() => focusedLabel(page), { timeout: 15_000 }).toBeNull();

    // Drag across the stage: the tracker turns (its anchors move), the page stays put.
    const before = await dots(page);
    const scrollBefore = await page.evaluate(() => window.scrollY);
    const width = page.viewportSize()!.width;
    await page.mouse.move(width * 0.3, height * 0.62);
    await page.mouse.down();
    for (let i = 1; i <= 20; i++) await page.mouse.move(width * 0.3 + i * 18, height * 0.62 + i * 5);
    await page.mouse.up();
    const moved = async () => {
      const after = (await dots(page))["Threaded body"];
      return Math.hypot(after.x - before["Threaded body"].x, after.y - before["Threaded body"].y);
    };
    await expect.poll(moved, { timeout: 15_000 }).toBeGreaterThan(40);
    expect(await page.evaluate(() => window.scrollY)).toBe(scrollBefore);
    await page.screenshot({ path: screenPath(testInfo, "inspect-02-turned") });

    expect(problems).toEqual([]);
  });
});
