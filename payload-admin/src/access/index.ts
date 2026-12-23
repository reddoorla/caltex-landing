import type { Access, PayloadRequest } from 'payload'

// Two roles. `admin` is Reddoor: it stages and publishes. `reviewer` is the
// client: it signs in, sees drafts and the preview, and cannot publish.
// `preview` is the API-key user the site's /preview routes read drafts with.
type Role = 'admin' | 'preview' | 'reviewer'

const role = (req: PayloadRequest): Role | undefined => (req.user as { role?: Role } | null)?.role

export const isAdmin: Access = ({ req }) => role(req) === 'admin'

export const isSignedIn: Access = ({ req }) => Boolean(req.user)

// The public reads published documents only; any signed-in user (and the
// preview API key) reads drafts too.
export const publishedOrSignedIn: Access = ({ req }) => {
  if (req.user) return true
  return { _status: { equals: 'published' } }
}
