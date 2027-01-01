import { test, expect } from "@playwright/test";

// The browser draws its ring on the button's edge, where this button has a 2px
// black border, so the ring could not be seen.
test("the header's Request Info button shows its focus ring clear of its border", async ({
  page,
}) => {
  await page.goto("/");
  const button = page.locator("nav").getByRole("button", { name: "Request Info" });
  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  await expect(button).toBeFocused();
  await expect(button).not.toHaveCSS("outline-style", "none");
  await expect(button).toHaveCSS("outline-offset", "3px");
});
