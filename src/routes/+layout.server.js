export const prerender = "auto";

import { createClient } from "$lib/prismicio";

export async function load({ fetch, cookies }) {
  const isPreviewSession = !!cookies.get("io.prismic.preview");

  const client = createClient({ fetch, cookies });

  const home = await client.getSingle("home");

  // Only the fields the layout renders. Returning the whole document put all
  // of `home` in every page's inline data, including the `s1`-`s8` legacy
  // fields nothing renders (and copy since taken off the site).
  const { logo, logo_mark, background_image, navigation } = home.data;
  const page = { data: { logo, logo_mark, background_image, navigation } };

  return {
    page,
    title: "Caltex Medical",
    meta_description: home.data.meta_description,
    meta_title: home.data.meta_title,
    meta_image: home.data.meta_image.url,
    isPreviewSession,
  };
}
