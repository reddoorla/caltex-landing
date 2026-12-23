import type { Endpoint, PayloadRequest } from 'payload'

// The smallest stand-in for a Prismic release: every document whose newest
// version is a draft is "in the release". GET lists them; POST publishes them
// all and starts one site build. Admin only.
type Pending = { id?: number | string; slug: string; title: string; type: 'global' | 'page'; updatedAt: string }

const pending = async (req: PayloadRequest): Promise<Pending[]> => {
  const out: Pending[] = []
  const pages = await req.payload.find({
    collection: 'pages',
    depth: 0,
    draft: true,
    limit: 500,
    req,
    where: { _status: { equals: 'draft' } },
  })
  for (const page of pages.docs) {
    out.push({ id: page.id, slug: page.slug, title: page.title, type: 'page', updatedAt: page.updatedAt })
  }
  const home = await req.payload.findGlobal({ slug: 'home', depth: 0, draft: true, req })
  if (home._status === 'draft') {
    out.push({ slug: 'home', title: 'Home', type: 'global', updatedAt: home.updatedAt ?? '' })
  }
  return out
}

const adminOnly = (req: PayloadRequest): Response | undefined =>
  (req.user as { role?: string } | null)?.role === 'admin'
    ? undefined
    : Response.json({ error: 'admin only' }, { status: 403 })

export const releaseEndpoints: Endpoint[] = [
  {
    handler: async (req) => adminOnly(req) ?? Response.json({ pending: await pending(req) }),
    method: 'get',
    path: '/release',
  },
  {
    handler: async (req) => {
      const refused = adminOnly(req)
      if (refused) return refused
      const docs = await pending(req)
      const context = { skipRebuild: true }
      for (const doc of docs) {
        if (doc.type === 'page') {
          await req.payload.update({
            id: doc.id!,
            collection: 'pages',
            context,
            data: { _status: 'published' },
            req,
          })
        } else {
          await req.payload.updateGlobal({ slug: 'home', context, data: { _status: 'published' }, req })
        }
      }
      if (docs.length && process.env.SITE_BUILD_HOOK) {
        await fetch(process.env.SITE_BUILD_HOOK, { body: '{}', method: 'POST' })
      }
      return Response.json({ published: docs })
    },
    method: 'post',
    path: '/release/publish',
  },
]
