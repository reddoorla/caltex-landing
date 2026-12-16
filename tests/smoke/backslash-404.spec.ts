import { test, expect } from "@playwright/test";

// @prismicio/client escapes `"` but not `\` when it builds a query, so a uid
// holding a backslash threw a ParsingError and the [uid] route answered 500
// (P1-145, 2026-12-16). No Prismic uid can hold a backslash or a control
// character, so each of these is a miss and must answer 404 like any other.
test("a backslash or control character in a uid answers 404, not 500", async ({ request }) => {
  for (const path of ["/foo%5C", "/%5C%22", "/a%0Ab", "/a%09b", "/a%0Db", "/a%7Fb"]) {
    const res = await request.get(path, { maxRedirects: 0 });
    expect(res.status(), path).toBe(404);
  }
});
