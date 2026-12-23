// Where the public site lives. The preview link carries a shared secret; the
// site trades it for a cookie and then reads drafts.
const site = () => process.env.SITE_URL || 'http://localhost:5173'

export const previewUrl = (path: string): string =>
  `${site()}/api/preview?secret=${encodeURIComponent(process.env.PREVIEW_SECRET || '')}&path=${encodeURIComponent(path)}`
