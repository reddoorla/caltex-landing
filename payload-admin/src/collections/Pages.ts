import type { CollectionConfig, Field } from 'payload'

import { isAdmin, publishedOrSignedIn } from '../access'
import { pageBlocks } from '../blocks'
import { rebuildSite } from '../hooks/rebuildSite'
import { previewUrl } from '../preview'

export const meta: Field = {
  name: 'meta',
  type: 'group',
  fields: [
    { name: 'title', type: 'text' },
    { name: 'description', type: 'textarea' },
    { name: 'image', type: 'upload', relationTo: 'media' },
  ],
  label: 'SEO & Metadata',
}

export const Pages: CollectionConfig = {
  slug: 'pages',
  access: {
    create: isAdmin,
    delete: isAdmin,
    read: publishedOrSignedIn,
    update: isAdmin,
  },
  admin: {
    defaultColumns: ['title', 'slug', '_status', 'updatedAt'],
    livePreview: { url: ({ data }) => previewUrl(`/${data?.slug ?? ''}`) },
    preview: (doc) => previewUrl(`/${doc?.slug ?? ''}`),
    useAsTitle: 'title',
  },
  fields: [
    { name: 'title', type: 'text', required: true },
    { name: 'slug', type: 'text', index: true, required: true, unique: true },
    { name: 'layout', type: 'blocks', blocks: pageBlocks },
    meta,
  ],
  hooks: { afterChange: [rebuildSite] },
  versions: { drafts: { schedulePublish: true }, maxPerDoc: 25 },
}
