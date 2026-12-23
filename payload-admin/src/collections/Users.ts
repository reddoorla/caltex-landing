import type { CollectionConfig } from 'payload'

import { isAdmin, isSignedIn } from '../access'

export const Users: CollectionConfig = {
  slug: 'users',
  access: {
    create: isAdmin,
    delete: isAdmin,
    read: isSignedIn,
    update: isAdmin,
  },
  admin: {
    useAsTitle: 'email',
  },
  auth: { useAPIKey: true },
  fields: [
    {
      name: 'role',
      type: 'select',
      defaultValue: 'reviewer',
      options: ['admin', 'reviewer', 'preview'],
      required: true,
      saveToJWT: true,
    },
  ],
  versions: false,
}
