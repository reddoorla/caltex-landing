import type { GlobalConfig } from 'payload'

import { isAdmin, publishedOrSignedIn } from '../access'
import { HomeHero } from '../blocks'
import { meta } from '../collections/Pages'
import { rebuildSite } from '../hooks/rebuildSite'
import { previewUrl } from '../preview'

const image = (name: string) => ({ name, type: 'upload' as const, relationTo: 'media' as const })

// Prismic's `home` singleton, without its unrendered s1 to s8 fields.
export const Home: GlobalConfig = {
  slug: 'home',
  access: { read: publishedOrSignedIn, update: isAdmin },
  admin: {
    livePreview: { url: () => previewUrl('/') },
    preview: () => previewUrl('/'),
  },
  fields: [
    image('logo'),
    image('logo_mark'),
    image('aed'),
    image('background_image'),
    {
      name: 'navigation',
      type: 'array',
      fields: [
        { name: 'label', type: 'text' },
        { name: 'page', type: 'relationship', relationTo: 'pages' },
      ],
    },
    { name: 'layout', type: 'blocks', blocks: [HomeHero] },
    meta,
  ],
  hooks: { afterChange: [rebuildSite] },
  versions: { drafts: { schedulePublish: true }, max: 25 },
}
