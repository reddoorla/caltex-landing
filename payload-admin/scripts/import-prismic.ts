// Runs the Prismic import against TURSO_DATABASE_URL. For a local file only:
// the Turso token is readable only inside the Netlify function, which imports
// through POST /api/maintenance/import instead.
import { getPayload } from 'payload'

import { importPrismic } from '../src/import/prismic'
import config from '../src/payload.config'

console.log(JSON.stringify(await importPrismic(await getPayload({ config }))))
process.exit(0)
