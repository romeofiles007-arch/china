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

// ── Task 2: แปลงหมวดเก่าที่บันทึกไว้ ─────────────────────────────────
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
const postingTemp = mkdtempSync(join(tmpdir(), 'biz-cat-'))
process.env.POSTING_DIR = postingTemp
const { cleanCategories, loadAccounts, loadQueue } = await import('../pipeline/lib/posting.mjs')
const { cleanSettings, DEFAULT_SETTINGS } = await import('../bridge/production.js')
const { migrateConfig } = await import('../pipeline/lib/config.mjs')

test('ตัวกรองหมวดของเพจ: ชื่อเก่า → ชื่อใหม่ ไม่ถูกทิ้ง', () => {
  assert.deepEqual(cleanCategories(['หมวด 1 · วรรณกรรมจีน & วีรบุรุษ', 'หมวด 3 · ตำนานจอมยุทธ์ & นิทานจีน', 'ขยะ']),
    ['หมวด 1 · ค้าขายและการตลาด', 'หมวด 2 · เงิน ออม และลงทุน'])
})
test('loadAccounts/loadQueue แปลงชื่อหมวดเก่า', () => {
  writeFileSync(join(postingTemp, 'accounts.json'), JSON.stringify({
    facebook: [{ id: 'a', categories: ['หมวด 2 · ปรัชญาจีนโบราณ'] }],
    youtube: [{ id: 'b', categories: ['หมวด 1 · วรรณกรรมจีน & วีรบุรุษ'] }],
    tiktok: [{ id: 'c', categories: ['หมวด 3 · ตำนานจอมยุทธ์ & นิทานจีน'] }],
  }))
  writeFileSync(join(postingTemp, 'queue.json'), JSON.stringify([
    { id: 'q1', category: 'หมวด 1 · วรรณกรรมจีน & วีรบุรุษ' }, { id: 'q2', category: 'อะไรไม่รู้' }, { id: 'q3' },
  ]))
  const a = loadAccounts()
  assert.deepEqual(a.facebook[0].categories, ['หมวด 3 · วิธีคิดและนิสัยคนสำเร็จ'])
  assert.deepEqual(a.youtube[0].categories, ['หมวด 1 · ค้าขายและการตลาด'])
  assert.deepEqual(a.tiktok[0].categories, ['หมวด 2 · เงิน ออม และลงทุน'])
  const q = loadQueue()
  assert.equal(q[0].category, 'หมวด 1 · ค้าขายและการตลาด')
  assert.equal(q[1].category, 'อะไรไม่รู้')
  assert.equal(q[2].category, undefined)
  rmSync(postingTemp, { recursive: true, force: true })
})
test('สัดส่วนหมวดผลิตต่อเนื่อง: รหัสเก่า → รหัสใหม่', () => {
  assert.deepEqual(cleanSettings({}, { ...DEFAULT_SETTINGS, genreShare: { sanguo: 50, sage: 30, tale: 20 } }).genreShare, { trade: 50, mindset: 30, money: 20 })
  // ชนกัน (buddha+sanguo → trade) รวมค่า
  assert.deepEqual(cleanSettings({}, { ...DEFAULT_SETTINGS, genreShare: { sanguo: 40, buddha: 20 } }).genreShare, { trade: 60 })
})
test('migrateConfig แปลง script.genre เก่า ไม่แตะ mix', () => {
  assert.equal(migrateConfig({ script: { genre: 'หมวด 2 · ปรัชญาจีนโบราณ' } }).script.genre, 'หมวด 3 · วิธีคิดและนิสัยคนสำเร็จ')
  assert.equal(migrateConfig({ script: { genre: 'mix' } }).script.genre, 'mix')
  assert.equal(migrateConfig({ script: {} }).script.genre, undefined)
})
test('loadAccounts: ชื่อหมวดที่ไม่รู้จักคงไว้ ไม่กลายเป็นรายการว่าง (รับทุกคลิป)', () => {
  mkdirSync(postingTemp, { recursive: true })
  writeFileSync(join(postingTemp, 'accounts.json'), JSON.stringify({ facebook: [{ id: 'a', categories: ['ขยะ', 'หมวด 2 · ปรัชญาจีนโบราณ', 'ขยะ'] }] }))
  assert.deepEqual(loadAccounts().facebook[0].categories, ['ขยะ', 'หมวด 3 · วิธีคิดและนิสัยคนสำเร็จ'])
  rmSync(postingTemp, { recursive: true, force: true })
})

// ── Task 8: กันซ้ำ แคปชัน ตัวละคร ─────────────────────────────────
import { dedupePrompt } from '../extension/dedupe.js'
import { postPrompt } from '../pipeline/lib/post.mjs'
import { activeCharacter, updateCharacter, clearCharacter } from '../pipeline/lib/character.mjs'
import { ROOT } from '../pipeline/lib/config.mjs'
test('dedupePrompt ตามแนวนิทานธุรกิจ ไม่มีชื่อวรรณกรรมเดิม', () => {
  const p = dedupePrompt([{ title: 'x' }], [])
  assert.match(p, /นิทานธุรกิจจีนโบราณ/)
  assert.match(p, /หลักธุรกิจเดียวกันในสถานการณ์เดียวกัน/)
  assert.ok(!/สามก๊ก|ขงเบ้ง|ไซอิ๋ว/.test(p))
})
test('postPrompt ตามแนวนิทานธุรกิจ ไม่มีชื่อวรรณกรรม/หนังสือ', () => {
  const p = postPrompt({ title: 't', script: 's' })
  assert.match(p, /นิทานธุรกิจจีนโบราณ/)
  assert.ok(!/สามก๊ก|ปรัชญาจีน|จอมยุทธ์/.test(p))
})
test('activeCharacter: หมวด trade ไม่มี figure ได้ตัวละครของผู้ใช้', () => {
  const slug = '_t8_char'
  const dir = join(ROOT, 'projects', slug, '00_ref')
  mkdirSync(dir, { recursive: true })
  writeFileSync(join(dir, 'profile.json'), JSON.stringify({ category: 'trade' }))
  try {
    updateCharacter({ enabled: true, description: 'พ่อค้าหนวดขาว' })
    assert.equal(activeCharacter(slug)?.description, 'พ่อค้าหนวดขาว')
  } finally {
    clearCharacter()
    rmSync(join(ROOT, 'projects', slug), { recursive: true, force: true })
  }
})
