// SPIKE: reads CalTex's content from Payload and hands it to the routes in the
// shape @prismicio/client returned, so the slice components, PrismicImage and
// PrismicRichText render it unchanged. This file and the three route edits are
// the whole per-site port.
import * as env from "$app/env/private";

const base = () => (env.PAYLOAD_URL || "http://localhost:3100").replace(/\/$/, "");

/** A Payload upload (depth >= 1) as a Prismic image field. */
const image = (media) =>
  media && typeof media === "object" && media.url
    ? {
        id: String(media.id),
        url: new URL(media.url, base()).href,
        alt: media.alt ?? null,
        copyright: null,
        dimensions: { width: media.width, height: media.height },
        edit: { x: 0, y: 0, zoom: 1, background: "transparent" },
      }
    : {};

/** Lexical editor state as Prismic rich text (paragraph, headings, strong, em, link). */
const richText = (state) =>
  (state?.root?.children ?? []).map((node) => {
    let text = "";
    const spans = [];
    const walk = (children, link) => {
      for (const child of children ?? []) {
        if (child.type === "text") {
          const start = text.length;
          text += child.text;
          const end = text.length;
          if (child.format & 1) spans.push({ type: "strong", start, end });
          if (child.format & 2) spans.push({ type: "em", start, end });
          if (link) spans.push({ type: "hyperlink", start, end, data: link });
        } else if (child.type === "link" || child.type === "autolink") {
          walk(child.children, {
            link_type: "Web",
            url: child.fields?.url,
            target: child.fields?.newTab ? "_blank" : undefined,
          });
        } else if (child.type === "linebreak") {
          text += "\n";
        }
      }
    };
    walk(node.children);
    const type = node.type === "heading" ? `heading${node.tag.slice(1)}` : "paragraph";
    return { type, text, spans, direction: "ltr" };
  });

const RICH = new Set(["body", "subheader"]);

const slice = (block) => {
  const { id, blockType, blockName, variation, ...fields } = block;
  const primary = {};
  for (const [key, value] of Object.entries(fields)) {
    if (RICH.has(key)) primary[key] = richText(value);
    else if (key === "cards")
      primary[key] = (value ?? []).map((card) => ({ icon: image(card.icon), label: card.label }));
    else if (key.endsWith("image")) primary[key] = image(value);
    else primary[key] = value ?? null;
  }
  return {
    id,
    slice_type: blockType,
    slice_label: null,
    variation: variation ?? "default",
    version: "payload",
    primary,
    items: [],
  };
};

const meta = (doc) => ({
  meta_title: doc.meta?.title ?? null,
  meta_description: doc.meta?.description ?? null,
  meta_image: image(doc.meta?.image),
});

const pageDoc = (doc) => ({
  id: String(doc.id),
  uid: doc.slug,
  type: "page",
  url: `/${doc.slug}`,
  last_publication_date: doc.updatedAt,
  data: {
    title: [{ type: "heading1", text: doc.title, spans: [] }],
    slices: (doc.layout ?? []).map(slice),
    ...meta(doc),
  },
});

const homeDoc = (doc) => ({
  id: "home",
  uid: null,
  type: "home",
  url: "/",
  last_publication_date: doc.updatedAt,
  data: {
    logo: image(doc.logo),
    logo_mark: image(doc.logo_mark),
    aed: image(doc.aed),
    background_image: image(doc.background_image),
    navigation: (doc.navigation ?? []).map((item) => ({
      label: item.label,
      link:
        item.page && typeof item.page === "object"
          ? {
              link_type: "Document",
              id: String(item.page.id),
              type: "page",
              uid: item.page.slug,
              url: `/${item.page.slug}`,
              tags: [],
              lang: "en-us",
              isBroken: false,
            }
          : { link_type: "Any" },
    })),
    slices: (doc.layout ?? []).map(slice),
    ...meta(doc),
  },
});

export class NotFoundError extends Error {}

/**
 * @param {{ fetch?: typeof globalThis.fetch, draft?: boolean }} [options]
 *   `draft` reads the newest draft of every document with the preview API key.
 */
export const createClient = ({ fetch = globalThis.fetch, draft = false } = {}) => {
  const get = async (path, query = {}) => {
    const url = new URL(`${base()}/api/${path}`);
    for (const [key, value] of Object.entries({ depth: 2, ...query })) url.searchParams.set(key, value);
    if (draft) url.searchParams.set("draft", "true");
    const response = await fetch(url, {
      headers: draft ? { Authorization: `users API-Key ${env.PAYLOAD_PREVIEW_API_KEY}` } : {},
    });
    if (!response.ok) throw new Error(`Payload ${response.status} for ${url.pathname}`);
    return response.json();
  };

  return {
    getSingle: async () => homeDoc(await get("globals/home")),
    getByUID: async (_type, uid) => {
      const found = await get("pages", { "where[slug][equals]": uid, limit: 1 });
      if (!found.docs[0]) throw new NotFoundError(uid);
      return pageDoc(found.docs[0]);
    },
    getAllByType: async () => (await get("pages", { limit: 500, depth: 0 })).docs.map(pageDoc),
  };
};

/**
 * True when the request is a preview one: under /preview, and carrying the
 * shared secret as `?token=` (the admin's live preview) or as the cookie
 * /api/preview set (a link sent to the client).
 * @param {{ params: Record<string, string | undefined>, url: URL, cookies: import('@sveltejs/kit').Cookies }} event
 */
export const isDraft = ({ params, url, cookies }) => {
  if (params.preview !== "preview" || !env.PREVIEW_SECRET) return false;
  const token = url.searchParams.get("token") ?? cookies.get(PREVIEW_COOKIE);
  return token === env.PREVIEW_SECRET;
};

export const PREVIEW_COOKIE = "payload-preview";
