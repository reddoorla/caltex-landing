// Creates the three users the approval flow needs, from environment variables,
// so no password or key is ever in the repo.
import { getPayload } from 'payload'

import config from '../src/payload.config'

const payload = await getPayload({ config })
// Payload 4 no longer skips access control in the Local API by default.
const system = { overrideAccess: true } as const

const users = [
  { email: 'admin@reddoor.test', password: process.env.SEED_ADMIN_PASSWORD, role: 'admin' },
  { email: 'client@reddoor.test', password: process.env.SEED_REVIEWER_PASSWORD, role: 'reviewer' },
  {
    apiKey: process.env.PREVIEW_API_KEY,
    email: 'preview@reddoor.test',
    enableAPIKey: true,
    password: process.env.SEED_ADMIN_PASSWORD,
    role: 'preview',
  },
] as const

for (const user of users) {
  if (!user.password) throw new Error('set SEED_ADMIN_PASSWORD, SEED_REVIEWER_PASSWORD, PREVIEW_API_KEY')
  const found = await payload.find({ ...system, collection: 'users', limit: 1, where: { email: { equals: user.email } } })
  if (found.docs[0]) await payload.update({ ...system, id: found.docs[0].id, collection: 'users', data: user as any })
  else await payload.create({ ...system, collection: 'users', data: user as any })
  console.log(`${user.role}: ${user.email}`)
}
process.exit(0)
