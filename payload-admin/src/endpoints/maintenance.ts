import type { Endpoint, PayloadRequest } from 'payload'

import { timingSafeEqual } from 'node:crypto'

import { importPrismic } from '../import/prismic'
import { migrations } from '../migrations'

// The Turso token is a Netlify secret: only the deployed function can read it.
// So the migration, the import and the "do writes last" check run in here.
// The routes exist only while MAINTENANCE_KEY is set on the site; unset it and
// redeploy to remove them.
const instance = { bootedAt: new Date().toISOString(), id: Math.random().toString(36).slice(2, 8) }
const system = { overrideAccess: true } as const
const context = { skipRebuild: true }
const TEST_SLUG = 'community'
const MARK = ' (write test)'

const allowed = (req: PayloadRequest) => {
  const want = Buffer.from(process.env.MAINTENANCE_KEY || '')
  const got = Buffer.from(req.headers.get('x-maintenance-key') || '')
  return want.length > 0 && want.length === got.length && timingSafeEqual(want, got)
}

const testPage = async (req: PayloadRequest, draft: boolean) =>
  (
    await req.payload.find({
      ...system,
      collection: 'pages',
      depth: 0,
      draft,
      limit: 1,
      where: { slug: { equals: TEST_SLUG } },
    })
  ).docs[0]

const actions: Record<string, (req: PayloadRequest) => Promise<unknown>> = {
  import: (req) => importPrismic(req.payload),
  migrate: (req) => req.payload.db.migrate({ migrations, shouldPrompt: false } as never),
  status: async ({ payload }) => ({
    media: (await payload.count({ ...system, collection: 'media' })).totalDocs,
    migrations: (await payload.find({ ...system, collection: 'payload-migrations', limit: 0 })).docs.map((m) => m.name),
    pages: (await payload.count({ ...system, collection: 'pages' })).totalDocs,
    users: (await payload.count({ ...system, collection: 'users' })).totalDocs,
  }),
  'write-read': async (req) => {
    const [draft, live] = [await testPage(req, true), await testPage(req, false)]
    return { draft: [draft._status, draft.title], published: [live._status, live.title] }
  },
  'write-revert': async (req) => {
    const live = await testPage(req, false)
    // Newest version is published again, then the throwaway draft version goes.
    await req.payload.update({
      ...system,
      id: live.id,
      collection: 'pages',
      context,
      data: { _status: 'published', title: live.title },
    })
    await req.payload.db.deleteVersions({
      collection: 'pages',
      where: { 'version.title': { equals: live.title + MARK } },
    })
    const left = await req.payload.countVersions({
      ...system,
      collection: 'pages',
      where: { 'version.title': { equals: live.title + MARK } },
    })
    return { testVersionsLeft: left.totalDocs, title: live.title }
  },
  'write-set': async (req) => {
    const live = await testPage(req, false)
    const saved = await req.payload.update({
      ...system,
      id: live.id,
      collection: 'pages',
      context,
      data: { title: live.title + MARK },
      draft: true,
    })
    return { _status: saved._status, title: saved.title, updatedAt: saved.updatedAt }
  },
}

export const maintenanceEndpoints: Endpoint[] = process.env.MAINTENANCE_KEY
  ? [
      {
        handler: async (req) => {
          if (!allowed(req)) return Response.json({ error: 'not found' }, { status: 404 })
          const action = actions[String(req.routeParams?.action)]
          if (!action) return Response.json({ error: 'no such action' }, { status: 400 })
          const start = Date.now()
          try {
            return Response.json({ instance, result: await action(req), ms: Date.now() - start })
          } catch (error) {
            req.payload.logger.error(error)
            return Response.json({ error: String(error), instance, ms: Date.now() - start }, { status: 500 })
          }
        },
        method: 'post',
        path: '/maintenance/:action',
      },
    ]
  : []
