import { expect, test, type Page } from "@playwright/test";
import { jumpTo, screenPath, scrollBy, settle, watchProblems } from "./helpers";

/** Page chapters, in order. */
const SECTIONS = ["top", "problem", "solution", "how-it-works", "gateway", "app", "value", "audience"];
const NAV_TARGETS = ["#solution", "#how-it-works", "#gateway", "#app", "#stories", "#contact"];
/** Dark chapters: their ground runs up behind the menu bar, so no strip of the section above shows. */
const FULL_SCREEN_TARGETS = ["#app", "#contact"];

const headerHeight = (page: Page) =>
  page.evaluate(() => parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--header-height")) * 16);

const topOf = (page: Page, selector: string) =>
  page.evaluate((target) => Math.round(document.querySelector(target)!.getBoundingClientRect().top), selector);

test.describe("whole site", () => {
  test("structure, overflow, errors and every section", async ({ page }, testInfo) => {
    // The long walk (with real finger drags back up through the pinned
    // chapters) is slow under software WebGL on touch emulation.
    test.setTimeout(900_000);
    const problems = watchProblems(page);
    await page.goto("/");
    await settle(page);

    // Every chapter exists exactly once, in page order; one footer.
    const order = await page.evaluate(
      (ids) => ids.map((id) => [document.querySelectorAll(`#${CSS.escape(id)}`).length, document.getElementById(id)?.getBoundingClientRect().top ?? NaN]),
      SECTIONS,
    );
    for (const [count] of order) expect(count).toBe(1);
    for (let i = 1; i < order.length; i++) expect(order[i][1]).toBeGreaterThan(order[i - 1][1]);
    await expect(page.locator("footer")).toHaveCount(1);
    // The footer is the contact destination: every "Get in Touch" lands on it.
    await expect(page.locator("footer#contact")).toHaveCount(1);
    expect(await page.evaluate(() => new Set([...document.querySelectorAll("[id]")].map((e) => e.id)).size)).toBe(
      await page.evaluate(() => document.querySelectorAll("[id]").length),
    );

    // Walk the page top to bottom with real scrolling, checking each chapter.
    const viewport = page.viewportSize()!;
    for (const id of SECTIONS) {
      const target = await page.evaluate((sectionId) => {
        const element = document.getElementById(sectionId)!;
        const anchor = element.closest(".pin-spacer") ?? element;
        return anchor.getBoundingClientRect().top + window.scrollY;
      }, id);
      await jumpTo(page, Math.max(0, target - 1));
      await page.screenshot({ path: screenPath(testInfo, `section-${id}`) });

      // No horizontal overflow anywhere along the way.
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(overflow, `horizontal overflow at #${id}`).toBeLessThanOrEqual(0);
    }

    // Footer reached; no broken images.
    await jumpTo(page, await page.evaluate(() => document.documentElement.scrollHeight));
    await expect(page.locator("footer")).toBeInViewport();
    await page.screenshot({ path: screenPath(testInfo, "section-footer") });
    const broken = await page.evaluate(() =>
      [...document.images].filter((image) => image.complete && image.naturalWidth === 0).map((image) => image.src),
    );
    expect(broken).toEqual([]);

    // Scrolling back up through both pinned chapters (the installation,
    // then the hero) returns cleanly to the top of the page.
    const afterInstall = await page.evaluate(() => {
      const stage = document.querySelector("[data-install-stage]")!;
      const anchor = stage.closest(".pin-spacer") ?? stage;
      return anchor.getBoundingClientRect().bottom + window.scrollY;
    });
    await jumpTo(page, afterInstall);
    for (let i = 0; i < 120 && (await page.evaluate(() => window.scrollY)) > 0; i++) {
      await scrollBy(page, testInfo, -viewport.height * 0.9);
      await page.waitForTimeout(120);
    }
    await settle(page);
    expect(await page.evaluate(() => window.scrollY)).toBe(0);
    // The installation story exists only on wide screens (with the 3D scene).
    if (viewport.width >= 960) expect(await page.locator("[data-install-stage]").getAttribute("data-progress")).toBe("0.000");

    expect(problems).toEqual([]);
  });

  test("navigation anchors land each chapter under the header", async ({ page }, testInfo) => {
    const problems = watchProblems(page);
    await page.goto("/");
    await settle(page);
    const header = await headerHeight(page);
    const desktopNav = page.getByRole("navigation", { name: "Primary" });
    const useDesktopNav = await desktopNav.isVisible();

    for (const hash of NAV_TARGETS) {
      if (useDesktopNav) {
        await page.locator(`header a[href="${hash}"]:visible`).click();
      } else {
        await page.getByRole("button", { name: /menu/i }).click();
        await page.getByRole("navigation", { name: "Mobile" }).locator(`a[href="${hash}"]`).click();
      }
      await settle(page);
      const top = await topOf(page, hash);
      // The pinned Solution story (from 960px) fills the screen too; stacked, it lands under the header.
      const pinnedStory = hash === "#solution" && page.viewportSize()!.width >= 960;
      if (pinnedStory || FULL_SCREEN_TARGETS.includes(hash)) {
        expect(top, `${hash} fills the screen to the top`).toBeGreaterThanOrEqual(-3);
        expect(top, `${hash} fills the screen to the top`).toBeLessThanOrEqual(0);
        const heading = await page.locator(`${hash}-title`).boundingBox();
        expect(heading!.y, `${hash} heading clears the header`).toBeGreaterThanOrEqual(header);
      } else {
        expect(top, `${hash} lands under the header`).toBeGreaterThanOrEqual(header - 2);
        expect(top, `${hash} lands under the header`).toBeLessThanOrEqual(header + 2);
      }
      if (hash === "#app") {
        // The heading is centred on the page.
        const box = (await page.locator("#app-title").boundingBox())!;
        expect(Math.abs(box.x + box.width / 2 - (await page.evaluate(() => document.documentElement.clientWidth)) / 2)).toBeLessThanOrEqual(1);
        // Both phones are whole on the screen, none cut at the foot.
        for (const image of await page.locator("#app img").all()) {
          const box = (await image.boundingBox())!;
          expect(box.y).toBeGreaterThanOrEqual(header);
          expect(box.y + box.height).toBeLessThanOrEqual(page.viewportSize()!.height);
        }
      }
      await page.screenshot({ path: screenPath(testInfo, `anchor-${hash.slice(1)}`) });
    }

    expect(problems).toEqual([]);
  });

  test("footer: page links resolve, and the email and phone are the owner's", async ({ page }) => {
    await page.goto("/");
    const links = await page.locator("footer a").evaluateAll((anchors) =>
      anchors.map((anchor) => {
        const href = anchor.getAttribute("href") ?? "";
        return { href, resolves: href.startsWith("#") && document.querySelector(href) !== null };
      }),
    );
    const pageLinks = links.filter((link) => link.href.startsWith("#"));
    expect(pageLinks.length).toBeGreaterThan(0);
    for (const link of pageLinks) expect(link.resolves, `footer link ${link.href}`).toBe(true);
    expect(links.filter((link) => !link.href.startsWith("#")).map((link) => link.href)).toEqual([
      "mailto:connect.dynvault@gmail.com",
      "tel:+917899033043",
      "https://dynvault.in/",
    ]);
    await expect(page.locator("footer")).toContainText("© 2026 DYNVAULT PRIVATE LIMITED. All rights reserved.");
    // The owner asked for the DPIIT recognition line to be removed.
    await expect(page.locator("footer")).not.toContainText("DIPP299930");
  });

  test("reduced motion: no pinned chapters", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    const problems = watchProblems(page);
    await page.goto("/");
    await settle(page);
    expect(await page.locator(".pin-spacer").count()).toBe(0);
    expect(problems).toEqual([]);
  });
});
