import type { Page, TestInfo } from "@playwright/test";

/** Console errors, uncaught exceptions and failed requests seen by a page. */
export function watchProblems(page: Page) {
  const problems: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") problems.push(`console: ${message.text()}`);
  });
  page.on("pageerror", (error) => problems.push(`exception: ${error.message}`));
  page.on("requestfailed", (request) => {
    // Navigations away and aborted prefetches are not failures of the page.
    if (request.failure()?.errorText.includes("ERR_ABORTED")) return;
    problems.push(`request failed: ${request.url()} ${request.failure()?.errorText}`);
  });
  page.on("response", (response) => {
    const url = response.url();
    // Browsers probe /favicon.ico on their own; the site declares app/icon.svg.
    if (response.status() >= 400 && !url.endsWith("/favicon.ico")) problems.push(`HTTP ${response.status()}: ${url}`);
  });
  return problems;
}

const isTouch = (testInfo: TestInfo) => Boolean(testInfo.project.use.hasTouch);

/** Waits until the page stops scrolling (Lenis and scrubbed timelines settle). */
export async function settle(page: Page, quietMs = 350) {
  await page.waitForFunction(
    (quiet) =>
      new Promise<boolean>((resolve) => {
        let last = window.scrollY;
        let still = performance.now();
        const check = () => {
          if (window.scrollY !== last) {
            last = window.scrollY;
            still = performance.now();
          }
          if (performance.now() - still >= quiet) resolve(true);
          else requestAnimationFrame(check);
        };
        requestAnimationFrame(check);
      }),
    quietMs,
  );
  // Let scrubbed timelines (scrub ≤ 0.6 s) catch up with the final position.
  await page.waitForTimeout(700);
}

/**
 * Scrolls by `distance` px the way a visitor would: mouse wheel on desktop
 * (through Lenis), a real touch drag on touch devices (native scrolling).
 */
export async function scrollBy(page: Page, testInfo: TestInfo, distance: number) {
  const viewport = page.viewportSize()!;
  if (isTouch(testInfo)) {
    // A real finger drag: touchstart, moves, touchend, through Chrome's
    // native touch scrolling (Lenis leaves touch alone). Long distances are
    // split into drags that fit the screen.
    const client = await page.context().newCDPSession(page);
    const x = Math.round(viewport.width / 2);
    // Short scrolls are one gentle drag; long ones, full swipes.
    const span = Math.round(viewport.height * (Math.abs(distance) > viewport.height * 0.5 ? 0.75 : 0.5));
    let remaining = distance;
    while (Math.abs(remaining) > 0.5) {
      const part = Math.sign(remaining) * Math.min(Math.abs(remaining), span);
      const startY = part > 0 ? Math.round(viewport.height * 0.88) : Math.round(viewport.height * 0.12);
      await client.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y: startY }] });
      const steps = 12;
      for (let i = 1; i <= steps; i++) {
        await client.send("Input.dispatchTouchEvent", {
          type: "touchMove",
          touchPoints: [{ x, y: Math.round(startY - (part * i) / steps) }],
        });
        await page.waitForTimeout(16);
      }
      // Hold briefly before lifting so the drag ends without a fling.
      await page.waitForTimeout(120);
      await client.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
      remaining -= part;
    }
    await client.detach();
  } else {
    await page.mouse.move(viewport.width / 2, viewport.height / 2);
    // Notch-sized steps for short scrolls; fewer, larger ones over long
    // distances (each wheel event waits for the page, which renders 3D in
    // software here).
    const step = Math.sign(distance) * Math.min(Math.abs(distance) > 400 ? 300 : 100, Math.abs(distance));
    for (let moved = 0; Math.abs(moved) < Math.abs(distance); moved += step) {
      await page.mouse.wheel(0, step);
      await page.waitForTimeout(16);
    }
  }
}

/** Jumps instantly to an absolute scroll position (setup only, not a user gesture). */
export async function jumpTo(page: Page, y: number) {
  await page.evaluate((top) => window.scrollTo({ top, behavior: "instant" }), y);
  await settle(page);
}

export const screenPath = (testInfo: TestInfo, name: string) =>
  `test-results/screens/${testInfo.project.name}/${name}.png`;
