import { test, expect } from "@playwright/test";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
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
    expect(imgs.filter((tag) => !/\salt=/.test(tag))).toEqual([]);
  });
}

// The rendered check above only bites while some live image has no alt text.
// This one holds when every image has it: each <PrismicImage> in src/ passes
// `fallbackAlt` (or an explicit `alt`), so clearing an alt in Prismic later
// cannot bring the missing attribute back.
test("every PrismicImage in src/ passes fallbackAlt or alt", () => {
  const files = readdirSync("src", { recursive: true, encoding: "utf8" }).filter((f) =>
    f.endsWith(".svelte"),
  );
  const tags = files.flatMap((f) =>
    (readFileSync(join("src", f), "utf8").match(/<PrismicImage\b[^>]*>/g) ?? []).map(
      (tag) => `${f}: ${tag}`,
    ),
  );
  expect(tags.length).toBeGreaterThan(0);
  expect(tags.filter((tag) => !/\s(?:fallbackAlt|alt)=/.test(tag))).toEqual([]);
});
