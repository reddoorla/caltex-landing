import type { Block, Field } from 'payload'

import { lexicalEditor } from '@payloadcms/richtext-lexical'

const image = (name: string): Field => ({ name, type: 'upload', relationTo: 'media' })

// Prismic's "paragraph, strong, em, hyperlink" rich text. Lexical's default
// feature set is wider than that; narrowing it per field is possible and left
// out of the spike.
const body = (name = 'body'): Field => ({ name, type: 'richText', editor: lexicalEditor() })

export const HomeHero: Block = {
  slug: 'home_hero',
  fields: [image('title_image'), image('aed_image'), { name: 'subtitle', type: 'text' }],
}

export const ImageBanner: Block = {
  slug: 'image_banner',
  fields: [image('background_image'), image('title_image')],
}

export const IconGrid: Block = {
  slug: 'icon_grid',
  fields: [
    {
      name: 'cards',
      type: 'array',
      fields: [image('icon'), { name: 'label', type: 'textarea' }],
    },
    { name: 'closing_text', type: 'text' },
  ],
}

export const ImageAndText: Block = {
  slug: 'image_and_text',
  fields: [
    {
      name: 'variation',
      type: 'select',
      defaultValue: 'default',
      options: ['default', 'contactDetails'],
      required: true,
    },
    image('image'),
    {
      name: 'heading',
      type: 'text',
      admin: { condition: (_, sibling) => sibling?.variation === 'contactDetails' },
    },
    body(),
  ],
}

export const CommunityFeature: Block = {
  slug: 'community_feature',
  fields: [image('title_image'), image('side_image'), body('subheader'), body()],
}

export const pageBlocks = [ImageBanner, IconGrid, ImageAndText, CommunityFeature]
