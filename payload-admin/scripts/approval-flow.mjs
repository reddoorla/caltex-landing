// SPIKE: walks the approval step end to end and prints each request with what
// came back. Needs a running admin (ADMIN) and site (SITE), and the seeded users.
const { ADMIN = 'http://localhost:3100', SITE = 'http://localhost:4173' } = process.env
const { PREVIEW_SECRET, SEED_ADMIN_PASSWORD, SEED_REVIEWER_PASSWORD } = process.env

const json = async (url, init) => {
  const response = await fetch(url, init)
  const text = await response.text()
  try {
    return { body: JSON.parse(text), status: response.status }
  } catch {
    return { body: text, status: response.status }
  }
}
const login = async (email, password) =>
  (
    await json(`${ADMIN}/api/users/login`, {
      body: JSON.stringify({ email, password }),
      headers: { 'Content-Type': 'application/json' },
      method: 'POST',
    })
  ).body.token
const auth = (token) => ({ Authorization: `JWT ${token}`, 'Content-Type': 'application/json' })
const h1 = async (url, init) => /<h1[^>]*>([^<]*)<\/h1>/.exec(await (await fetch(url, init)).text())?.[1]
const page = (doc) => ({ _status: doc?._status, title: doc?.title })
let n = 0
const step = (what, result) => console.log(`${++n}. ${what}\n   -> ${JSON.stringify(result)}\n`)

const admin = await login('admin@reddoor.test', SEED_ADMIN_PASSWORD)
const client = await login('client@reddoor.test', SEED_REVIEWER_PASSWORD)
const bySlug = `${ADMIN}/api/pages?where[slug][equals]=aed-programs&depth=0`
const original = (await json(bySlug)).body.docs[0]
const id = original.id
const edit = `${original.title} (draft edit)`

let r = await json(`${ADMIN}/api/pages/${id}?draft=true&depth=0`, {
  body: JSON.stringify({ _status: 'draft', title: edit }),
  headers: auth(admin),
  method: 'PATCH',
})
step(`Reddoor saves a draft: PATCH /api/pages/${id}?draft=true`, { status: r.status, ...page(r.body.doc) })
step('The public API still serves the published version (no auth)', (await json(bySlug)).body.docs.map(page))
step('The "release": GET /api/release as admin', (await json(`${ADMIN}/api/release`, { headers: auth(admin) })).body)
step('The live page, GET /aed-programs, h1', await h1(`${SITE}/aed-programs`))
const link = await fetch(`${SITE}/api/preview?secret=${PREVIEW_SECRET}&path=/aed-programs`, { redirect: 'manual' })
const cookie = (link.headers.get('set-cookie') || '').split(';')[0]
step('The preview link: GET /api/preview?secret=…&path=/aed-programs', {
  location: link.headers.get('location'),
  setsCookie: cookie.split('=')[0],
  status: link.status,
})
step('The preview page with that cookie, GET /preview/aed-programs, h1', await h1(`${SITE}/preview/aed-programs`, { headers: { cookie } }))
step('The same URL without the cookie gets the published page, h1', await h1(`${SITE}/preview/aed-programs`))
r = await fetch(`${SITE}/api/preview?secret=wrong&path=/`, { redirect: 'manual' })
step('A wrong secret: GET /api/preview?secret=wrong', { body: await r.text(), status: r.status })
r = await json(`${ADMIN}/api/pages/${id}?draft=true&depth=0`, { headers: auth(client) })
step('The client reads the draft in the admin API', { status: r.status, ...page(r.body) })
r = await json(`${ADMIN}/api/pages/${id}`, { body: JSON.stringify({ _status: 'published' }), headers: auth(client), method: 'PATCH' })
step('The client cannot publish: PATCH _status=published as reviewer', { errors: r.body.errors?.map((e) => e.message), status: r.status })
r = await json(`${ADMIN}/api/release/publish`, { headers: auth(client), method: 'POST' })
step('Nor through the release endpoint: POST /api/release/publish as reviewer', r)
r = await json(`${ADMIN}/api/pages/versions?where[parent][equals]=${id}&depth=0&limit=5`, { headers: auth(admin) })
step('Version history of the page (newest first)', r.body.docs?.map((v) => ({ latest: v.latest, ...page(v.version) })) ?? r.body)
r = await json(`${ADMIN}/api/release/publish`, { headers: auth(admin), method: 'POST' })
step('Reddoor publishes the release: POST /api/release/publish as admin', r)
step('The public API now serves the edit', (await json(bySlug)).body.docs.map(page))
step('The release is empty', (await json(`${ADMIN}/api/release`, { headers: auth(admin) })).body)

// Put the page back as it was.
await json(`${ADMIN}/api/pages/${id}`, { body: JSON.stringify({ _status: 'published', title: original.title }), headers: auth(admin), method: 'PATCH' })
step('Restored', (await json(bySlug)).body.docs.map(page))
