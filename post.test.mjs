import { test } from 'node:test'
import assert from 'node:assert/strict'
import { istTime, isDue, storageAuth, pickTrack, fbSteps, needsFacebook, reelParams } from './post.mjs'

test('IST time is 5:30 ahead of UTC', () => {
  assert.equal(istTime('2026-12-01', '12:30').toISOString(), '2026-12-01T07:00:00.000Z')
})
test('only approved items at or after their time are due', () => {
  const at = new Date('2026-12-01T07:00:00Z')
  const item = { date: '2026-12-01', time_ist: '12:30', status: 'approved' }
  assert.equal(isDue(item, at), true)
  assert.equal(isDue(item, new Date('2026-12-01T06:59:00Z')), false)
  assert.equal(isDue({ ...item, status: 'preview' }, at), false)
  assert.equal(isDue({ ...item, status: 'posted' }, at), false)
})

test('Supabase key goes in the right headers', () => {
  assert.deepEqual(storageAuth('sb_secret_abc'), { apikey: 'sb_secret_abc', Authorization: 'Bearer sb_secret_abc' })
  assert.deepEqual(storageAuth('eyJx'), { apikey: 'eyJx', Authorization: 'Bearer eyJx' })
})

test('reels get a track: named, none, or rotated by date', () => {
  const list = ['a.mp3', 'b.mp3', 'c.mp3']
  const reel = { type: 'reel', date: '2026-12-01' }
  assert.equal(pickTrack({ ...reel, music: 'b.mp3' }, list), 'b.mp3')
  assert.equal(pickTrack({ ...reel, music: 'none' }, list), null)
  assert.equal(pickTrack({ type: 'image', date: '2026-12-01' }, list), null)
  assert.equal(pickTrack(reel, []), null)
  assert.notEqual(pickTrack(reel, list), pickTrack({ ...reel, date: '2026-12-02' }, list))
})

test('Facebook gets the same media and caption', () => {
  const urls = ['u1', 'u2']
  assert.deepEqual(fbSteps({ type: 'image', caption: 'hi' }, urls, 'P'), [['/P/photos', { url: 'u1', caption: 'hi' }]])
  const c = fbSteps({ type: 'carousel', caption: 'hi' }, urls, 'P')
  assert.deepEqual(c.map(([p]) => p), ['/P/photos', '/P/photos', '/P/feed'])
  assert.equal(c[0][1].published, 'false')
  assert.equal(c.at(-1)[1].message, 'hi')
  assert.deepEqual(fbSteps({ type: 'reel' }, urls, 'P'), [['/P/video_reels', { upload_phase: 'start' }]])
  assert.throws(() => fbSteps({ type: 'story' }, urls, 'P'))
})

test('catch-up copies only Instagram posts missing on Facebook, oldest first', () => {
  const q = [
    { date: '2026-11-25', time_ist: '08:00', status: 'posted' },
    { date: '2026-11-23', time_ist: '02:20', status: 'posted' },
    { date: '2026-11-24', time_ist: '20:50', status: 'posted', fbId: 'x' },
    { date: '2026-11-22', time_ist: '10:00', status: 'approved' },
  ]
  assert.deepEqual(needsFacebook(q).map((i) => i.date), ['2026-11-23', '2026-11-25'])
  q[0].fbOrder = 1
  assert.deepEqual(needsFacebook(q).map((i) => i.date), ['2026-11-25', '2026-11-23'])
  q[3].fbOrder = 2 // not on Instagram yet, but picked for the Page
  q[1].fb = false
  assert.deepEqual(needsFacebook(q).map((i) => i.date), ['2026-11-25', '2026-11-22'])
})

test('trial Reels send trial_params and skip share_to_feed', () => {
  const trial = reelParams({ caption: 'c', trial: true }, 'u')
  assert.deepEqual(JSON.parse(trial.trial_params), { graduation_strategy: 'SS_PERFORMANCE' })
  assert.equal(trial.share_to_feed, undefined)
  assert.equal(reelParams({ caption: 'c' }, 'u').share_to_feed, 'true')
})
