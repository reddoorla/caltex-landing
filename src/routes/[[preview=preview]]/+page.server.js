import { createClient, isDraft } from "$lib/payload";

export async function load({ fetch, cookies, params, url }) {
  const client = createClient({ fetch, draft: isDraft({ params, url, cookies }) });

  const page = await client.getSingle("home");

  return {
    page,
    title: "Caltex Medical",
    meta_description: page.data.meta_description,
    meta_title: page.data.meta_title,
    meta_image: page.data.meta_image.url,
  };
}

export function entries() {
  return [{}];
}
