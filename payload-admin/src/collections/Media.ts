import type { CollectionConfig } from 'payload'

import { isAdmin } from '../access'

export const Media: CollectionConfig = {
  slug: 'media',
  access: {
    create: isAdmin,
    delete: isAdmin,
    read: () => true,
    update: isAdmin,
  },
  fields: [
    // Not required: Prismic allows an image with no alt, and CalTex has some.
    { name: 'alt', type: 'text' },
    // The Prismic asset this file was copied from, so a re-import updates
    // instead of duplicating.
    { name: 'prismicId', type: 'text', admin: { readOnly: true }, index: true },
  ],
  upload: true,
}
