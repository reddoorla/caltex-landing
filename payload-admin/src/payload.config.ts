import { sqliteAdapter } from '@payloadcms/db-sqlite'
import { cloudStoragePlugin } from '@payloadcms/plugin-cloud-storage'
import { lexicalEditor } from '@payloadcms/richtext-lexical'
import path from 'path'
import { buildConfig } from 'payload'
import { fileURLToPath } from 'url'

import { Media } from './collections/Media'
import { Pages } from './collections/Pages'
import { Users } from './collections/Users'
import { maintenanceEndpoints } from './endpoints/maintenance'
import { releaseEndpoints } from './endpoints/release'
import { Home } from './globals/Home'
import { netlifyBlobs } from './storage/netlifyBlobs'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

// A deployed Netlify function has no NETLIFY variable (the build has); it
// does have Lambda's.
const onNetlify = Boolean(process.env.NETLIFY || process.env.AWS_LAMBDA_FUNCTION_NAME)

// Our agent sessions carry a TURSO_DATABASE_URL of their own, for the fleet's
// live database. Refuse anything but the spike's database or a local file, so a
// script run from one of those sessions cannot migrate the wrong one.
const databaseUrl = process.env.TURSO_DATABASE_URL || ''
if (!/^(libsql:\/\/caltex-payload-spike-|file:)/.test(databaseUrl)) {
  throw new Error('TURSO_DATABASE_URL is not the caltex-payload-spike database or a file: URL')
}

export default buildConfig({
  admin: {
    importMap: {
      baseDir: path.resolve(dirname),
    },
    livePreview: {
      breakpoints: [
        { name: 'phone', height: 844, label: 'Phone', width: 390 },
        { name: 'tablet', height: 1000, label: 'Tablet', width: 900 },
        { name: 'desktop', height: 800, label: 'Desktop', width: 1280 },
      ],
    },
    user: Users.slug,
  },
  collections: [Users, Media, Pages],
  cors: [process.env.SITE_URL || 'http://localhost:5173'],
  db: sqliteAdapter({
    client: {
      authToken: process.env.TURSO_TOKEN,
      url: databaseUrl,
    },
  }),
  editor: lexicalEditor(),
  endpoints: [...releaseEndpoints, ...maintenanceEndpoints],
  globals: [Home],
  plugins: [
    cloudStoragePlugin({
      collections: { media: { adapter: netlifyBlobs } },
      // On in a Netlify function, and for a script given the site id and a token.
      enabled: onNetlify || Boolean(process.env.NETLIFY_BLOBS_TOKEN),
    }),
  ],
  serverURL: process.env.PAYLOAD_PUBLIC_URL || '',
  secret: process.env.PAYLOAD_SECRET || '',
  typescript: {
    outputFile: path.resolve(dirname, 'payload-types.ts'),
  },
})
