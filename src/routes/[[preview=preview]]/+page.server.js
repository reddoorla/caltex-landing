import { createClient } from "$lib/prismicio";

export async function load({ fetch, cookies }) {
  const client = createClient({ fetch, cookies });

  const home = await client.getSingle("home");

  // Only the slice zone: see the note in src/routes/+layout.server.js.
  const page = { data: { slices: home.data.slices } };

  return {
    page,
    title: "Caltex Medical",
    meta_description: home.data.meta_description,
    meta_title: home.data.meta_title,
    meta_image: home.data.meta_image.url,
  };
}

export function entries() {
  return [{}];
}
