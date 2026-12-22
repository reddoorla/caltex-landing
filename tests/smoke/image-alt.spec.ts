import { test, expect } from "@playwright/test";
import { smokeRoutes } from "./routes";

// An <img> with no alt attribute makes a screen reader announce the file
// name. A Prismic image whose alt text is empty renders `alt=""` (decorative)
// through `fallbackAlt`, never a missing attribute; real alt text is content,
// written in Prismic. No browser: this reads the response body.
for (const route of smokeRoutes.filter((r) => (r.expectStatus ?? 200) === 200)) {
  test(`${route.path} (${route.name}) has no image without an alt attribute`, async ({
    request,
  }) => {
    const response = await request.get(route.path);
    expect(response.status()).toBe(200);
    const html = await response.text();
    const imgs = html.match(/<img\b[^>]*>/g) ?? [];
    expect(imgs.length).toBeGreaterThan(0);
    expect(imgs.filter((tag) => !/\salt=/.test(tag))).toEqual([]);
  });
}
