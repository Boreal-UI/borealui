import { test, expect, type Page } from "@playwright/test";

test.setTimeout(45000);

async function focusRings(page: Page) {
  return page.evaluate(() => {
    const rings: string[] = [];
    for (let node = document.activeElement; node && node !== document.body; node = node.parentElement) {
      const style = getComputedStyle(node);
      if (style.outlineStyle !== "none" && parseFloat(style.outlineWidth) > 0) {
        rings.push(`${node.tagName}.${node.className}`);
      }
    }
    return rings;
  });
}

for (const variant of ["core", "next"]) {
  for (const forcedColors of ["none", "active"] as const) {
    test(`${variant}: single keyboard focus outline (${forcedColors})`, async ({ page }) => {
      await page.emulateMedia({ forcedColors });
      await page.goto(`/__tests__/browser/index.html?mode=focus&variant=${variant}`);
      await page.getByTestId("focus-start").focus();
      const card = page.getByTestId("nested-card");
      const cardShadow = await card.evaluate(node => getComputedStyle(node).boxShadow);
      let reachedEnd = false;
      for (let i = 0; i < 60; i++) {
        await page.keyboard.press("Tab");
        if (await page.getByTestId("focus-end").evaluate(node => node === document.activeElement)) {
          reachedEnd = true;
          break;
        }
        await expect.poll(() => focusRings(page)).toHaveLength(1);
        if (i === 0) {
          await expect(page.getByRole("textbox", { name: "Email address" })).toBeFocused();
          await expect.poll(() => card.evaluate(node => getComputedStyle(node).boxShadow)).toBe(cardShadow);
        }
      }
      expect(reachedEnd).toBe(true);
      // Popup inputs and options own their indicator independently of the trigger.
      await page.getByRole("button", { name: /^Multiple/ }).click();
      const search = page.getByRole("combobox", { name: "Filter options" });
      await search.focus();
      await expect.poll(() => focusRings(page)).toHaveLength(1);
    });
  }
}
