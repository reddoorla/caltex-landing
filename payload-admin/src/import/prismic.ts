// One-way copy of CalTex's published Prismic content into Payload. It only
// reads from Prismic (the public CDN API, master ref) and is safe to re-run:
// media are matched on the Prismic asset id, pages on their slug.
import type { Payload } from 'payload'

import { toLexical } from './lexical'

const REPO = process.env.PRISMIC_REPOSITORY || 'caltex-landing'
const api = `https://${REPO}.cdn.prismic.io/api/v2`
const context = { skipRebuild: true }

type Image = { alt?: null | string; id?: string; url?: string }
type Slice = { primary: Record<string, any>; slice_type: string; variation: string }
type Doc = { data: Record<string, any>; id: string; type: string; uid: null | string }

export const importPrismic = async (payload: Payload) => {
  // Payload 4 no longer skips access control in the Local API by default.
  const system = { overrideAccess: true } as const
  const counts = { mediaCreated: 0, mediaReused: 0, pages: 0 }

  const media = async (image: Image | undefined): Promise<null | number> => {
    if (!image?.url || !image.id) return null
    const found = await payload.find({ ...system,
      collection: 'media',
      limit: 1,
      where: { prismicId: { equals: image.id } },
    })
    if (found.docs[0]) {
      counts.mediaReused++
      return found.docs[0].id
    }
    const source = image.url.split('?')[0]
    const response = await fetch(source)
    if (!response.ok) throw new Error(`${response.status} for ${source}`)
    const data = Buffer.from(await response.arrayBuffer())
    const name = decodeURIComponent(source.split('/').pop()!).replace(/^[\w-]{16,}_/, '')
    const created = await payload.create({ ...system,
      collection: 'media',
      data: { alt: image.alt ?? undefined, prismicId: image.id },
      file: {
        name,
        data,
        mimetype: response.headers.get('content-type') || 'application/octet-stream',
        size: data.length,
      },
    })
    counts.mediaCreated++
    return created.id
  }

  const block = async (slice: Slice): Promise<Record<string, unknown>> => {
    const p = slice.primary
    switch (slice.slice_type) {
      case 'community_feature':
        return {
          blockType: 'community_feature',
          body: toLexical(p.body),
          side_image: await media(p.side_image),
          subheader: toLexical(p.subheader),
          title_image: await media(p.title_image),
        }
      case 'home_hero':
        return {
          aed_image: await media(p.aed_image),
          blockType: 'home_hero',
          subtitle: p.subtitle,
          title_image: await media(p.title_image),
        }
      case 'icon_grid': {
        const cards = []
        for (const card of p.cards ?? []) cards.push({ icon: await media(card.icon), label: card.label })
        return { blockType: 'icon_grid', cards, closing_text: p.closing_text }
      }
      case 'image_and_text':
        return {
          blockType: 'image_and_text',
          body: toLexical(p.body),
          heading: p.heading,
          image: await media(p.image),
          variation: slice.variation,
        }
      case 'image_banner':
        return {
          background_image: await media(p.background_image),
          blockType: 'image_banner',
          title_image: await media(p.title_image),
        }
      default:
        throw new Error(`no Payload block for slice ${slice.slice_type}`)
    }
  }

  const layout = async (slices: Slice[] = []) => {
    const out = []
    for (const slice of slices) out.push(await block(slice))
    return out
  }

  const meta = async (data: Record<string, any>) => ({
    description: data.meta_description,
    image: await media(data.meta_image),
    title: data.meta_title,
  })

  const { refs } = await (await fetch(api)).json()
  const ref = refs.find((r: { isMasterRef: boolean }) => r.isMasterRef).ref
  const { results } = (await (
    await fetch(`${api}/documents/search?ref=${ref}&pageSize=100`)
  ).json()) as { results: Doc[] }

  const pageIds = new Map<string, number>()
  for (const doc of results.filter((d) => d.type === 'page')) {
    const data = {
      _status: 'published' as const,
      slug: doc.uid!,
      layout: await layout(doc.data.slices),
      meta: await meta(doc.data),
      title: doc.data.title.map((n: { text: string }) => n.text).join(' '),
    }
    const existing = await payload.find({ ...system,
      collection: 'pages',
      draft: true,
      limit: 1,
      where: { slug: { equals: doc.uid } },
    })
    const saved = existing.docs[0]
      ? await payload.update({ ...system, id: existing.docs[0].id, collection: 'pages', context, data: data as any })
      : await payload.create({ ...system, collection: 'pages', context, data: data as any })
    pageIds.set(doc.id, saved.id)
    counts.pages++
  }

  const home = results.find((d) => d.type === 'home')!
  await payload.updateGlobal({ ...system,
    slug: 'home',
    context,
    data: {
      _status: 'published',
      aed: await media(home.data.aed),
      background_image: await media(home.data.background_image),
      layout: await layout(home.data.slices),
      logo: await media(home.data.logo),
      logo_mark: await media(home.data.logo_mark),
      meta: await meta(home.data),
      navigation: home.data.navigation.map((item: { label: string; link: { id: string } }) => ({
        label: item.label,
        page: pageIds.get(item.link.id),
      })),
    } as any,
  })

  return { ...counts, home: 1, prismicRef: ref }
}
