import { test } from 'node:test'
import assert from 'node:assert/strict'
import { istTime, isDue, storageAuth, pickTrack } from './post.mjs'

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
