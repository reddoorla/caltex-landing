export const prerender = "auto";

import { createClient } from "$lib/prismicio";

export async function load({ fetch, cookies }) {
  const isPreviewSession = !!cookies.get("io.prismic.preview");

  const client = createClient({ fetch, cookies });

  const home = await client.getSingle("home");

  // Only the fields the layout renders. Returning the whole document put all
  // of `home` in every page's inline data, including the 26 `s1`-`s8` legacy
  // fields nothing renders (72% of the document, and copy since taken off the
  // site).
  const { logo, logo_mark, background_image, navigation } = home.data;
  const { meta_description, meta_title, meta_image } = home.data;
  const page = {
    data: {
      logo,
      logo_mark,
      background_image,
      navigation,
      meta_description,
      meta_title,
      meta_image,
    },
  };

  return {
    page,
    title: "Caltex Medical",
    meta_description: page.data.meta_description,
    meta_title: page.data.meta_title,
    meta_image: page.data.meta_image.url,
    isPreviewSession,
  };
}
