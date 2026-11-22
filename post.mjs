// Posts approved, due items from queue/*.json to Instagram, then marks them "posted".
// Media goes to a public Supabase Storage bucket first, because Instagram fetches it by URL.
import { readFileSync, writeFileSync, readdirSync } from 'node:fs'

// System-user tokens from Meta's Unified login use graph.facebook.com; Instagram-login tokens (IGAA...) use graph.instagram.com.
const API = `https://${process.env.IG_API_HOST || 'graph.facebook.com'}/v21.0`
const { IG_USER_ID, IG_TOKEN, SUPABASE_URL, SUPABASE_SERVICE_KEY, DRY_RUN } = process.env
const BUCKET = 'social'

/** "2026-12-01" + "12:30" in IST, as a Date. */
export const istTime = (date, time) => new Date(`${date}T${time}:00+05:30`)
export const isDue = (item, now = new Date()) => item.status === 'approved' && istTime(item.date, item.time_ist) <= now

async function call(path, params = {}, method = 'POST') {
  const url = new URL(API + path)
  for (const [k, v] of Object.entries({ ...params, access_token: IG_TOKEN })) url.searchParams.set(k, v)
  const res = await fetch(url, { method })
  const body = await res.json()
  if (!res.ok || body.error) throw new Error(`${path}: ${JSON.stringify(body.error ?? body)}`)
  return body
}

/** Old service_role keys are JWTs (eyJ...) and go in Authorization; new secret keys (sb_secret_...) go only in apikey. */
export const storageAuth = (key) => (key?.startsWith('eyJ') ? { apikey: key, Authorization: `Bearer ${key}` } : { apikey: key })

async function upload(file) {
  const type = file.endsWith('.mp4') ? 'video/mp4' : 'image/png'
  const res = await fetch(`${SUPABASE_URL}/storage/v1/object/${BUCKET}/${file}`, {
    method: 'POST',
    headers: { ...storageAuth(SUPABASE_SERVICE_KEY), 'Content-Type': type, 'x-upsert': 'true' },
    body: readFileSync(`media/${file}`),
  })
  if (!res.ok) throw new Error(`upload ${file}: ${res.status} ${await res.text()}`)
  return `${SUPABASE_URL}/storage/v1/object/public/${BUCKET}/${file}`
}

async function waitReady(id) {
  for (let i = 0; i < 40; i++) {
    const { status_code } = await call(`/${id}`, { fields: 'status_code' }, 'GET')
    if (status_code === 'FINISHED') return
    if (status_code === 'ERROR') throw new Error(`media ${id} failed to process`)
    await new Promise((r) => setTimeout(r, 15000))
  }
  throw new Error(`media ${id} still processing after 10 minutes`)
}

async function publish(item) {
  const urls = await Promise.all(item.files.map(upload))
  const me = `/${IG_USER_ID}/media`
  let id
  if (item.type === 'image') id = (await call(me, { image_url: urls[0], caption: item.caption })).id
  else if (item.type === 'reel') {
    id = (await call(me, { media_type: 'REELS', video_url: urls[0], caption: item.caption, share_to_feed: 'true' })).id
    await waitReady(id)
  } else if (item.type === 'carousel') {
    const children = []
    for (const u of urls) children.push((await call(me, { image_url: u, is_carousel_item: 'true' })).id)
    id = (await call(me, { media_type: 'CAROUSEL', children: children.join(','), caption: item.caption })).id
    await waitReady(id)
  } else throw new Error(`unknown type ${item.type}`)
  return (await call(`/${IG_USER_ID}/media_publish`, { creation_id: id })).id
}

/** Setup check: reads the account name and uploads one image, without posting anything. */
async function check() {
  const { username } = await call(`/${IG_USER_ID}`, { fields: 'username' }, 'GET')
  console.log(`Instagram OK: @${username}`)
  const url = await upload('day1/day1-logo-reveal.png')
  const res = await fetch(url, { method: 'HEAD' })
  if (!res.ok) throw new Error(`storage file is not public (${res.status}): is the "social" bucket public?`)
  console.log(`Supabase OK: ${url}`)
}

async function main() {
  if (process.env.CHECK === 'true') return check()
  let posted = 0
  for (const f of readdirSync('queue').filter((f) => f.endsWith('.json')).sort()) {
    const queue = JSON.parse(readFileSync(`queue/${f}`, 'utf8'))
    for (const item of queue.filter((i) => isDue(i))) {
      console.log(`${DRY_RUN ? '[dry run] ' : ''}posting ${item.date} ${item.time_ist} ${item.type}: ${item.files.join(', ')}`)
      if (DRY_RUN) continue
      item.mediaId = await publish(item) // a failure throws: the run fails, GitHub emails you, nothing is marked posted
      item.status = 'posted'
      item.postedAt = new Date().toISOString()
      writeFileSync(`queue/${f}`, JSON.stringify(queue, null, 1) + '\n') // save after each post so a later failure never re-posts it
      posted++
    }
  }
  console.log(`${posted} posted`)
}

if (process.argv[1]?.endsWith('post.mjs')) main().catch((e) => { console.error(e.message); process.exit(1) })
