// Posts approved, due items from queue/*.json to Instagram, then marks them "posted".
// Media goes to a public Supabase Storage bucket first, because Instagram fetches it by URL.
import { readFileSync, writeFileSync, readdirSync, existsSync, mkdtempSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { tmpdir } from 'node:os'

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

async function publish(item) {
  const track = pickTrack(item, tracks())
  if (track) console.log(`  music: ${track}`)
  const urls = track
    ? [await upload(item.files[0], withMusic(`media/${item.files[0]}`, `music/${track}`))]
    : await Promise.all(item.files.map((f) => upload(f)))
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
