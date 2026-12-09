import test from 'node:test'
import assert from 'node:assert/strict'
import { CATEGORIES, MIX_GENRES, CONCEPT, categoryOf, currentGenre } from '../extension/prompts.js'
import { migrateProfile, detectCategory } from '../pipeline/lib/clip_profile.mjs'

test('หมวดใหม่ 3 หมวด + self', () => {
  assert.deepEqual(CATEGORIES.map((c) => c.id), ['trade', 'money', 'mindset', 'self'])
  assert.deepEqual(MIX_GENRES, ['หมวด 1 · ค้าขายและการตลาด', 'หมวด 2 · เงิน ออม และลงทุน', 'หมวด 3 · วิธีคิดและนิสัยคนสำเร็จ'])
  assert.equal(CONCEPT, 'business')
})
test('ชื่อและรหัสเก่าทุกแบบ → หมวดใหม่', () => {
  for (const [old, id] of [['sanguo', 'trade'], ['sage', 'mindset'], ['tale', 'money'], ['buddha', 'trade'], ['monk', 'mindset'], ['dhamma', 'money'],
    ['หมวด 1 · วรรณกรรมจีน & วีรบุรุษ', 'trade'], ['หมวด 2 · ปรัชญาจีนโบราณ', 'mindset'], ['หมวด 3 · ตำนานจอมยุทธ์ & นิทานจีน', 'money'], ['หมวด 1 · สามก๊ก & วีรบุรุษจีน', 'trade']])
    assert.equal(categoryOf(old)?.id, id, old)
  assert.equal(currentGenre('หมวด 2 · ปรัชญาจีนโบราณ'), 'หมวด 3 · วิธีคิดและนิสัยคนสำเร็จ')
  assert.equal(currentGenre('mix'), null)
  assert.equal(currentGenre('อะไรก็ไม่รู้'), null)
})
test('migrateProfile ย้ายรหัสเก่าและของยุคธรรมะ', () => {
  assert.equal(migrateProfile({ category: 'sanguo' }).category, 'trade')
  assert.equal(migrateProfile({ category: 'buddha' }).category, 'trade')
  assert.equal(migrateProfile({ category: 'tale' }).category, 'money')
})
test('detectCategory เดาจากคำในชื่อเรื่อง', () => {
  assert.equal(detectCategory('เถ้าแก่ที่ไม่ยอมกู้เงินแม้ร้านจะเจ๊ง'), 'money')
  assert.equal(detectCategory('ลูกจ้างที่ตื่นตีสี่ทุกวันจนเป็นนิสัย'), 'mindset')
  assert.equal(detectCategory('ร้านชาที่ขายแพงกว่าข้างๆ สามเท่า'), 'trade')
})
