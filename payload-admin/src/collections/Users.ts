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
  hooks: {
    // Whoever fills in "create first user" is Reddoor. Without this they would
    // be saved with the form's default role, reviewer, and could edit nothing.
    beforeValidate: [
      async ({ data, operation, req }) => {
        if (operation !== 'create') return data
        const { totalDocs } = await req.payload.count({ collection: 'users', overrideAccess: true, req })
        return totalDocs === 0 ? { ...data, role: 'admin' } : data
      },
    ],
  },
  versions: false,
}
