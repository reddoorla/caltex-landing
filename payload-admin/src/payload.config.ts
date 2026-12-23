import { sqliteAdapter } from '@payloadcms/db-sqlite'
import { cloudStoragePlugin } from '@payloadcms/plugin-cloud-storage'
import { lexicalEditor } from '@payloadcms/richtext-lexical'
import fs from 'fs'
import path from 'path'
import { buildConfig } from 'payload'
import { fileURLToPath } from 'url'

import { Media } from './collections/Media'
import { Pages } from './collections/Pages'
import { Users } from './collections/Users'
import { releaseEndpoints } from './endpoints/release'
import { Home } from './globals/Home'
import { netlifyBlobs } from './storage/netlifyBlobs'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

// SPIKE ONLY. No Turso database could be created for the spike, so on Netlify
// the function carries a seeded SQLite file and copies it to /tmp at cold
// start. Each instance then has its own throwaway copy: reads are real, writes
// do not last. With Turso this block goes and DATABASE_URL is a libsql:// URL.
const bundledDb = () => {
  const target = '/tmp/payload.db'
  if (!fs.existsSync(target)) {
    const source = ['seed/payload.db', 'payload-admin/seed/payload.db']
      .map((candidate) => path.resolve(process.cwd(), candidate))
      .find((candidate) => fs.existsSync(candidate))
    if (source) fs.copyFileSync(source, target)
  }
  return `file:${target}`
}
// A deployed Netlify function has no NETLIFY variable (the build has); it
// does have Lambda's.
const onNetlify = Boolean(process.env.NETLIFY || process.env.AWS_LAMBDA_FUNCTION_NAME)
const databaseUrl =
  onNetlify && !process.env.DATABASE_URL?.startsWith('libsql:')
    ? bundledDb()
    : process.env.DATABASE_URL || ''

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
      authToken: process.env.DATABASE_AUTH_TOKEN,
      url: databaseUrl,
    },
  }),
  editor: lexicalEditor(),
  endpoints: releaseEndpoints,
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
