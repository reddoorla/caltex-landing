import { test, expect } from "@playwright/test";
import { smokeRoutes } from "./routes";

// What a search engine and a link preview read. No browser: this reads the
// response body. The canonical is always the production URL of the page, so
// the netlify.app host, a deploy preview and `/preview/...` all point at it.
const ORIGIN = "https://www.caltexmedical.com";

const attr = (html: string, tag: RegExp) => html.match(tag)?.[1];

for (const route of smokeRoutes.filter((r) => (r.expectStatus ?? 200) === 200)) {
  test(`${route.path} (${route.name}) names its canonical URL and link-preview tags`, async ({
    request,
  }) => {
    const html = await (await request.get(route.path)).text();
    expect(attr(html, /<link rel="canonical" href="([^"]*)"/)).toBe(ORIGIN + route.path);
    expect(attr(html, /<meta property="og:url" content="([^"]*)"/)).toBe(ORIGIN + route.path);
    expect(attr(html, /<meta property="og:title" content="([^"]*)"/)).toBe(
      attr(html, /<title>([^<]*)<\/title>/),
    );
    expect(attr(html, /<meta property="og:description" content="([^"]*)"/)).toBeTruthy();
    expect(html).not.toMatch(/<meta name="robots"/);
  });
}

test("/preview/our-story is not indexed and points at /our-story", async ({ request }) => {
  const response = await request.get("/preview/our-story");
  expect(response.status()).toBe(200);
  const html = await response.text();
  expect(attr(html, /<meta name="robots" content="([^"]*)"/)).toBe("noindex");
  expect(attr(html, /<link rel="canonical" href="([^"]*)"/)).toBe(ORIGIN + "/our-story");
});

test("/preview is not indexed and points at the home page", async ({ request }) => {
  const html = await (await request.get("/preview")).text();
  expect(attr(html, /<meta name="robots" content="([^"]*)"/)).toBe("noindex");
  expect(attr(html, /<link rel="canonical" href="([^"]*)"/)).toBe(ORIGIN + "/");
});

test("a 404 names no canonical URL", async ({ request }) => {
  const response = await request.get("/this-page-does-not-exist");
  expect(response.status()).toBe(404);
  const html = await response.text();
  expect(html).not.toMatch(/rel="canonical"/);
  expect(html).not.toMatch(/property="og:url"/);
});

test("/slice-simulator, a tooling route, names no canonical URL", async ({ request }) => {
  const response = await request.get("/slice-simulator");
  expect(response.status()).toBe(200);
  expect(await response.text()).not.toMatch(/rel="canonical"/);
});
