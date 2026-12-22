import { test, expect } from "@playwright/test";
import { smokeRoutes } from "./routes";

// `home` still holds 26 `s1`-`s8` fields from before the move to slices
// (CLAUDE.md). Nothing renders them, and some hold copy the client has since
// taken off the site, so no page may ship them in its HTML or inline data.
// No browser: this reads the response body.
for (const route of smokeRoutes.filter((r) => (r.expectStatus ?? 200) === 200)) {
  test(`${route.path} (${route.name}) ships no unrendered home field`, async ({ request }) => {
    const response = await request.get(route.path);
    expect(response.status()).toBe(200);
    const html = await response.text();
    // The page did render its data: the layout's nav labels are in the payload.
    expect(html).toContain("navigation");
    expect(html.match(/\bs[1-8]_[a-z_]+/g) ?? []).toEqual([]);
  });
}
