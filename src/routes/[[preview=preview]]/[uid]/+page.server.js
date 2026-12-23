import { asText } from "@prismicio/client";
import { error } from "@sveltejs/kit";

import { createClient, isDraft, NotFoundError } from "$lib/payload";

export async function load({ params, fetch, cookies, parent, url }) {
  // A uid holding a backslash or a control character is a 404 before any
  // query: no Prismic uid can hold one, and @prismicio/client does not escape
  // `\` when it builds the query, so `/foo%5C` (uid `foo\`) would otherwise
  // throw a ParsingError and answer 500. (Ported from
  // reddoorla/reddoor-starter#262, 2026-12-16.)
  if (/[\\\p{Cc}]/u.test(params.uid)) error(404, "Page not found");

  const client = createClient({ fetch, draft: isDraft({ params, url, cookies }) });

  let page;
  try {
    page = await client.getByUID("page", params.uid);
  } catch (e) {
    if (e instanceof NotFoundError) error(404, "Page not found");
    throw e;
  }

  const home = (await parent()).page.data;

  return {
    page,
    title: `${asText(page.data.title)} | Caltex Medical`,
    meta_description: page.data.meta_description || home.meta_description,
    meta_title: page.data.meta_title || home.meta_title,
    meta_image: page.data.meta_image.url || home.meta_image.url,
  };
}

export async function entries() {
  const client = createClient();

  const pages = await client.getAllByType("page");

  return pages.map((page) => {
    return { uid: page.uid };
  });
}
