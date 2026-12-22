import { createClient } from "$lib/prismicio";

export async function load({ fetch, cookies }) {
  const client = createClient({ fetch, cookies });

  const home = await client.getSingle("home");

  // Only the slice zone: see the note in src/routes/+layout.server.js, which
  // also returns the title and meta values for this page.
  return { page: { data: { slices: home.data.slices } } };
}

export function entries() {
  return [{}];
}
