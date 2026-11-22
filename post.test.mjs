import { test } from 'node:test'
import assert from 'node:assert/strict'
import { istTime, isDue, storageAuth } from './post.mjs'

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
