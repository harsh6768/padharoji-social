// Posts approved, due items from queue/*.json to Instagram (and the Facebook Page, when FB_PAGE_ID is set), then marks them "posted".
// Media goes to a public Supabase Storage bucket first, because Instagram fetches it by URL.
import { readFileSync, writeFileSync, readdirSync, existsSync, mkdtempSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { tmpdir } from 'node:os'

// System-user tokens from Meta's Unified login use graph.facebook.com; Instagram-login tokens (IGAA...) use graph.instagram.com.
const API = `https://${process.env.IG_API_HOST || 'graph.facebook.com'}/v21.0`
const { IG_USER_ID, IG_TOKEN, SUPABASE_URL, SUPABASE_SERVICE_KEY, DRY_RUN, FB_PAGE_ID, FB_TOKEN } = process.env
const FB = 'https://graph.facebook.com/v21.0'
const BUCKET = 'social'

/** "2026-12-01" + "12:30" in IST, as a Date. */
export const istTime = (date, time) => new Date(`${date}T${time}:00+05:30`)
export const isDue = (item, now = new Date()) => item.status === 'approved' && istTime(item.date, item.time_ist) <= now

async function call(path, params = {}, method = 'POST', base = API, token = IG_TOKEN) {
  const url = new URL(base + path)
  for (const [k, v] of Object.entries({ ...params, access_token: token })) url.searchParams.set(k, v)
  const res = await fetch(url, { method })
  const body = await res.json()
  if (!res.ok || body.error) throw new Error(`${path}: ${JSON.stringify(body.error ?? body)}`)
  return body
}

/** Storage wants the legacy service_role key (a JWT, eyJ...) in both headers. New sb_secret_ keys are rejected. */
export const storageAuth = (key) => ({ apikey: key, Authorization: `Bearer ${key}` })

/** Music tracks in music/, sorted. Reels get one mixed in, because the API can't add Instagram's own songs. */
export const tracks = (dir = 'music') => (existsSync(dir) ? readdirSync(dir).filter((f) => /\.(mp3|m4a|wav)$/i.test(f)).sort() : [])

/** "none" = silent; a file name = that track; otherwise rotate by date, so two days in a row never share a track. */
export function pickTrack(item, list) {
  if (item.type !== 'reel' || item.music === 'none' || !list.length) return null
  if (item.music) return item.music
  return list[Math.floor(Date.parse(item.date) / 864e5) % list.length]
}

/** Mixes a track under a silent video: trimmed to the video's length, fade in 0.5s, fade out 1.5s. Returns the new file's path. */
export function withMusic(video, track, out = `${mkdtempSync(`${tmpdir()}/reel-`)}/reel.mp4`) {
  const len = Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', video]).toString())
  execFileSync('ffmpeg', ['-y', '-v', 'error', '-i', video, '-i', track, '-map', '0:v', '-map', '1:a', '-c:v', 'copy',
    '-af', `afade=t=in:d=0.5,afade=t=out:st=${Math.max(0, len - 1.5)}:d=1.5`, '-c:a', 'aac', '-b:a', '128k', '-ar', '44100', '-t', String(len), out])
  return out
}

async function upload(file, local = `media/${file}`) {
  const type = file.endsWith('.mp4') ? 'video/mp4' : 'image/png'
  const res = await fetch(`${SUPABASE_URL}/storage/v1/object/${BUCKET}/${file}`, {
    method: 'POST',
    headers: { ...storageAuth(SUPABASE_SERVICE_KEY), 'Content-Type': type, 'x-upsert': 'true' },
    body: readFileSync(local),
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

/** Uploads the post's files (a Reel with its music mixed in) and returns their public URLs. */
async function mediaUrls(item) {
  const track = pickTrack(item, tracks())
  if (track) console.log(`  music: ${track}`)
  return track
    ? [await upload(item.files[0], withMusic(`media/${item.files[0]}`, `music/${track}`))]
    : Promise.all(item.files.map((f) => upload(f)))
}

/** Posts for the Facebook catch-up: on Instagram already, or picked with fbOrder (Harsh's order for the Page); never "fb": false. */
export const needsFacebook = (queue) => queue.filter((i) => (i.status === 'posted' || i.fbOrder) && !i.fbId && i.fb !== false)
  .sort((a, b) => (a.fbOrder ?? 1e9) - (b.fbOrder ?? 1e9) || istTime(a.date, a.time_ist) - istTime(b.date, b.time_ist))

/** Instagram container params for a Reel. trial: true = Trial Reel (shown to non-followers first; Instagram moves it to followers if it does well). */
export function reelParams(item, url) {
  const p = { media_type: 'REELS', video_url: url, caption: item.caption }
  if (item.trial) p.trial_params = JSON.stringify({ graduation_strategy: 'SS_PERFORMANCE' })
  else p.share_to_feed = 'true'
  return p
}

async function publish(item) {
  const urls = await mediaUrls(item)
  const me = `/${IG_USER_ID}/media`
  let id
  if (item.type === 'image') id = (await call(me, { image_url: urls[0], caption: item.caption })).id
  else if (item.type === 'reel') {
    id = (await call(me, reelParams(item, urls[0]))).id
    await waitReady(id)
  } else if (item.type === 'carousel') {
    const children = []
    for (const u of urls) children.push((await call(me, { image_url: u, is_carousel_item: 'true' })).id)
    id = (await call(me, { media_type: 'CAROUSEL', children: children.join(','), caption: item.caption })).id
    await waitReady(id)
  } else throw new Error(`unknown type ${item.type}`)
  return { id: (await call(`/${IG_USER_ID}/media_publish`, { creation_id: id })).id, urls }
}

/** Facebook API calls a page post makes, in order. Pure, so the test can check it without posting. */
export function fbSteps(item, urls, page) {
  if (item.type === 'image') return [[`/${page}/photos`, { url: urls[0], caption: item.caption }]]
  if (item.type === 'carousel') return [ // a multi-photo post: upload each photo unpublished, then one feed post with all of them
    ...urls.map((u) => [`/${page}/photos`, { url: u, published: 'false' }]),
    [`/${page}/feed`, { message: item.caption }],
  ]
  if (item.type === 'reel') return [[`/${page}/video_reels`, { upload_phase: 'start' }]]
  throw new Error(`unknown type ${item.type}`)
}

/** Posts the same media and caption to the Facebook Page. Uses the Page's own token, read with the system-user token. */
async function publishFacebook(item, urls) {
  const { access_token: pageToken } = await call(`/${FB_PAGE_ID}`, { fields: 'access_token' }, 'GET', FB, FB_TOKEN)
  const fb = (path, params) => call(path, params, 'POST', FB, pageToken)
  const steps = fbSteps(item, urls, FB_PAGE_ID)
  if (item.type === 'image') return (await fb(...steps[0])).post_id
  if (item.type === 'carousel') {
    const ids = []
    for (const s of steps.slice(0, -1)) ids.push((await fb(...s)).id)
    const [path, params] = steps.at(-1)
    ids.forEach((id, i) => { params[`attached_media[${i}]`] = JSON.stringify({ media_fbid: id }) })
    return (await fb(path, params)).id
  }
  // Reel: start, let Facebook fetch the file from Supabase, then publish.
  const { video_id } = await fb(...steps[0])
  const res = await fetch(`https://rupload.facebook.com/video-upload/v21.0/${video_id}`, { method: 'POST', headers: { Authorization: `OAuth ${pageToken}`, file_url: urls[0] } })
  if (!res.ok) throw new Error(`reel upload: ${res.status} ${await res.text()}`)
  await fb(`/${FB_PAGE_ID}/video_reels`, { upload_phase: 'finish', video_id, video_state: 'PUBLISHED', description: item.caption })
  return video_id
}

/** Setup check: reads the account name and uploads one image, without posting anything. */
async function check() {
  const { username } = await call(`/${IG_USER_ID}`, { fields: 'username' }, 'GET')
  console.log(`Instagram OK: @${username}`)
  const url = await upload('day1/day1-logo-reveal.png')
  const res = await fetch(url, { method: 'HEAD' })
  if (!res.ok) throw new Error(`storage file is not public (${res.status}): is the "social" bucket public?`)
  console.log(`Supabase OK: ${url}`)
  if (FB_PAGE_ID) {
    const { name } = await call(`/${FB_PAGE_ID}`, { fields: 'name,access_token' }, 'GET', FB, FB_TOKEN)
    console.log(`Facebook Page OK: ${name}`)
  }
}

/** One-time catch-up: copies posts already on Instagram to the Facebook Page. Safe to run again: it skips posts that have an fbId. */
async function backfill(limit = Infinity) {
  let done = 0
  if (!FB_PAGE_ID || !FB_TOKEN) throw new Error('add the FB_PAGE_ID and FB_TOKEN secrets first (README part H)')
  for (const f of readdirSync('queue').filter((f) => f.endsWith('.json')).sort()) {
    const queue = JSON.parse(readFileSync(`queue/${f}`, 'utf8'))
    for (const item of needsFacebook(queue)) {
      if (done++ >= limit) return
      console.log(`${DRY_RUN ? '[dry run] ' : ''}to facebook: ${item.date} ${item.time_ist} ${item.type}: ${item.files.join(', ')}`)
      if (DRY_RUN) continue
      item.fbId = await publishFacebook(item, await mediaUrls(item)) // here a failure stops the run, so nothing is skipped silently
      delete item.fbError
      writeFileSync(`queue/${f}`, JSON.stringify(queue, null, 1) + '\n')
    }
  }
}

async function main() {
  if (process.env.CHECK === 'true') return check()
  if (process.env.BACKFILL === 'all') return backfill()
  if (Number(process.env.BACKFILL) > 0) return backfill(Number(process.env.BACKFILL))
  let posted = 0
  for (const f of readdirSync('queue').filter((f) => f.endsWith('.json')).sort()) {
    const queue = JSON.parse(readFileSync(`queue/${f}`, 'utf8'))
    for (const item of queue.filter((i) => isDue(i))) {
      console.log(`${DRY_RUN ? '[dry run] ' : ''}posting ${item.date} ${item.time_ist} ${item.type}: ${item.files.join(', ')}`)
      if (DRY_RUN) continue
      const { id, urls } = await publish(item) // a failure throws: the run fails, GitHub emails you, nothing is marked posted
      item.mediaId = id
      item.status = 'posted'
      item.postedAt = new Date().toISOString()
      const save = () => writeFileSync(`queue/${f}`, JSON.stringify(queue, null, 1) + '\n') // save after each post so a later failure never re-posts it
      save()
      posted++
      // Facebook is a bonus: a failure is logged and saved on the item, but never stops Instagram posting.
      if (FB_PAGE_ID && FB_TOKEN && !item.fbId && item.fb !== false) { // fbId: already on the Page from the catch-up
        try { item.fbId = await publishFacebook(item, urls); console.log(`  facebook: ${item.fbId}`) } catch (e) { item.fbError = e.message; console.error(`  facebook failed: ${e.message}`) }
        save()
      }
    }
  }
  console.log(`${posted} posted`)
}

if (process.argv[1]?.endsWith('post.mjs')) main().catch((e) => { console.error(e.message); process.exit(1) })
