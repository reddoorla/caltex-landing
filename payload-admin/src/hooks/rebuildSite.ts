import type { PayloadRequest } from 'payload'

// The public site is prerendered, so a publish has to start a build. Fires
// only when a document is published, never on a draft save.
export const rebuildSite = async ({
  doc,
  req,
}: {
  doc: { _status?: string }
  req: PayloadRequest
}): Promise<typeof doc> => {
  const hook = process.env.SITE_BUILD_HOOK
  if (doc?._status === 'published' && hook && !req.context?.skipRebuild) {
    try {
      await fetch(hook, { body: '{}', method: 'POST' })
    } catch (error) {
      req.payload.logger.error({ err: error, msg: 'site build hook failed' })
    }
  }
  return doc
}
