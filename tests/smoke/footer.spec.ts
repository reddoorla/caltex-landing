import { test, expect } from "@playwright/test";

// It said "All right reserved" (reddoorla/reddoor-maintenance#2306).
test("the footer says all rights are reserved", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("footer")).toContainText(
    `©${new Date().getFullYear()}  |   All rights reserved`,
  );
});
