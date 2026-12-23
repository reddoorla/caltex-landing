import * as env from "$app/env/private";
import { redirect } from "@sveltejs/kit";
import { PREVIEW_COOKIE } from "$lib/payload";

export const prerender = false;

// SPIKE: the link Payload's "Preview" button and a share link open. It trades
// the shared secret for a cookie and lands on the page's /preview route.
// `?end` clears the cookie and returns to the published page.
export function GET({ url, cookies }) {
  const path = url.searchParams.get("path") || "/";
  const safe = path.startsWith("/") && !path.startsWith("//") ? path : "/";
  const options = { path: "/", httpOnly: true, secure: true, sameSite: "none" };

  if (url.searchParams.has("end")) {
    cookies.delete(PREVIEW_COOKIE, options);
    redirect(307, safe);
  }
  if (!env.PREVIEW_SECRET || url.searchParams.get("secret") !== env.PREVIEW_SECRET) {
    return new Response("Invalid preview link", { status: 401 });
  }
  cookies.set(PREVIEW_COOKIE, env.PREVIEW_SECRET, { ...options, maxAge: 60 * 60 * 8 });
  redirect(307, `/preview${safe === "/" ? "" : safe}`);
}
