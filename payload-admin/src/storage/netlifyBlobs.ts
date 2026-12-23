// SPIKE: a Payload storage adapter over Netlify Blobs. Payload 4 beta.15 ships
// adapters for S3, R2, Azure, GCS, Vercel Blob and UploadThing, and none for
// Netlify Blobs, so this is ours to keep if Netlify hosts the admin.
import type { Adapter } from '@payloadcms/plugin-cloud-storage/types'

import { getStore } from '@netlify/blobs'
import { getFilePrefix } from '@payloadcms/plugin-cloud-storage/utilities'

const STORE = 'payload-media'

// Inside a Netlify function the store needs no credentials. Outside one (the
// import script on a laptop or in CI) it takes the site id and a token.
const store = () =>
  process.env.NETLIFY_BLOBS_TOKEN && process.env.NETLIFY_SITE_ID
    ? getStore({ name: STORE, siteID: process.env.NETLIFY_SITE_ID, token: process.env.NETLIFY_BLOBS_TOKEN })
    : getStore(STORE)

export const netlifyBlobs: Adapter = ({ collection, prefix: collectionPrefix }) => ({
  name: 'netlify-blobs',
  copyFile: async ({ from, to }) => {
    const found = await store().getWithMetadata(from, { type: 'arrayBuffer' })
    if (found) await store().set(to, found.data, { metadata: found.metadata })
  },
  deleteFile: async ({ storageFilePath }) => store().delete(storageFilePath),
  handleDelete: async ({ storageFilePath }) => store().delete(storageFilePath),
  handleUpload: async ({ file, storageFilePath }) => {
    const data = file.buffer.buffer.slice(
      file.buffer.byteOffset,
      file.buffer.byteOffset + file.buffer.byteLength,
    ) as ArrayBuffer
    await store().set(storageFilePath, data, { metadata: { mimeType: file.mimeType } })
  },
  staticHandler: async (req, { doc, params }) => {
    // Payload 4 stores each file under its own object key; the plugin resolves it.
    const prefix = await getFilePrefix({
      collection,
      collectionPrefix,
      doc,
      filename: params.filename,
      isOriginal: params.isOriginal,
      prefixQueryParam: params.prefix,
      req,
      uploadReference: params.uploadReference,
    })
    const key = prefix ? `${prefix}/${params.filename}` : params.filename
    const found = await store().getWithMetadata(key, { type: 'stream' })
    if (!found) return new Response('Not found', { status: 404 })
    return new Response(found.data, {
      headers: {
        'Cache-Control': 'public, max-age=31536000, immutable',
        'Content-Type': String(found.metadata?.mimeType || 'application/octet-stream'),
        ...(found.etag ? { ETag: found.etag } : {}),
      },
    })
  },
})
