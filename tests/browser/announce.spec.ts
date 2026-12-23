import { expect, test } from "@playwright/test";
import en from "../../messages/en.json" with { type: "json" };
import { loadSample } from "./data";

test("one live region announces what the screen now says", async ({ page }) => {
  await loadSample(page, "orange-ozone-day");
  await page.goto("/en/");
  const live = page.getByRole("status");
  await expect(live).toHaveCount(1);
  await page.locator('input[value="central"]').click();
  await page.locator('input[value="sports"]').click();
  await page.locator('input[value="16"]').click();
  await expect(live).toHaveText((en as Record<string, string>)["headline.earlier"]);
});
