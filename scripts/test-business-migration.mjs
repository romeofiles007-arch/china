// คลิป/ค่าที่บันทึกไว้ก่อนเปลี่ยนแนว ต้องยังใช้ได้ตามหมวดใหม่ (spec 2026-12-09 §6)
import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { clipCategory, acceptsCategory } from '../pipeline/lib/posting.mjs'
import { detectCategory } from '../pipeline/lib/clip_profile.mjs'
import { panelPick } from '../pipeline/lib/topics.mjs'
import { currentGenre, CATEGORIES } from '../extension/prompts.js'

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8')
const name = (id) => CATEGORIES.find((c) => c.id === id).name

// C1 — คลิปเก่าที่ผลิตเสร็จแล้ว (profile.json ยังเป็นรหัสเก่า) ต้องได้หมวดใหม่ ไม่ใช่ null
test('clipCategory: โปรไฟล์รหัสเก่า → ชื่อหมวดใหม่ · เพจที่รับเฉพาะหมวดนั้นรับคลิป', () => {
  const root = mkdtempSync(join(tmpdir(), 'clipcat-'))
  try {
    const put = (slug, profile) => {
      mkdirSync(join(root, 'projects', slug, '00_ref'), { recursive: true })
      writeFileSync(join(root, 'projects', slug, '00_ref', 'profile.json'), JSON.stringify(profile))
    }
    put('old_sanguo', { category: 'sanguo' })
    put('old_tale', { category: 'tale' })
    put('old_monk', { category: 'monk' })
    put('new_money', { category: 'money' })
    put('weird', { category: 'อะไรก็ไม่รู้' })
    assert.equal(clipCategory('old_sanguo', root), name('trade'))
    assert.equal(clipCategory('old_tale', root), name('money'))
    assert.equal(clipCategory('old_monk', root), name('mindset'))
    assert.equal(clipCategory('new_money', root), name('money'))
    assert.equal(clipCategory('weird', root), null)
    assert.equal(clipCategory('missing', root), null)
    assert.ok(acceptsCategory({ categories: [name('trade')] }, clipCategory('old_sanguo', root)))
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
})

// I1 — แผงข้างเก็บชื่อหมวดเก่าไว้ใน chrome.storage → bridge ต้องแปลง ไม่ใช่กลายเป็น mix เงียบๆ
test('currentGenre: ชื่อหมวดปัจจุบันคืนชื่อเดิม · ชื่อเก่าคืนชื่อใหม่', () => {
  for (const c of CATEGORIES) assert.equal(currentGenre(c.name), c.name)
  assert.equal(currentGenre('หมวด 2 · ปรัชญาจีนโบราณ'), name('mindset'))
})
test('bridge/ui.js: รับแนวจากแผงข้างผ่าน currentGenre (ชื่อเก่าไม่กลายเป็น mix)', () => {
  const ui = read('bridge/ui.js')
  assert.ok(!/GENRES\.includes\(\s*(body\.)?genre\s*\)/.test(ui), 'ยังเช็คแนวด้วย GENRES.includes อยู่')
  assert.match(ui, /currentGenre\(body\.genre\)/)
})
test('sidepanel.js: แปลง S.genre รุ่นเก่าตอนโหลดแผง', () => {
  const src = read('extension/sidepanel.js')
  const load = src.slice(src.indexOf('async function load()'), src.indexOf('const save = '))
  assert.match(load, /categoryGenre\(S\.genre\)/)
})

// I2 — คำสั้นที่เป็นส่วนของคำอื่นต้องไม่ดึงหมวดผิด
test('detectCategory: ไว้ใจ/สนใจ/ช่างทอง ไม่ใช่หมวดเงินหรือวิธีคิด', () => {
  assert.equal(detectCategory('ร้านชาที่ลูกค้าไว้ใจทั้งเมือง'), 'trade')
  assert.equal(detectCategory('ช่างทองที่ไม่ยอมลดราคา'), 'trade')
  assert.equal(detectCategory('ป้าเหมยกับผ้าม้วนที่ไม่มีใครสนใจ'), 'trade')
  assert.equal(detectCategory('เถ้าแก่ที่เข้าใจลูกค้าเกินไป'), 'trade')
  assert.equal(detectCategory('พ่อค้าที่ซื้อทองคำตอนทุกคนเทขาย'), 'money')
  assert.equal(detectCategory('เถ้าแก่ที่ตัดสินใจปิดร้านในวันที่ขายดีที่สุด'), 'mindset')
  assert.equal(detectCategory('ลูกจ้างที่ใจร้อนจนเสียลูกค้าคนสำคัญ'), 'mindset')
})

// I3 — หัวข้อที่เลือกจากรายการที่แผงข้างเสนอ ต้องเก็บหลักธุรกิจ (theme) และหมวดของแถวไว้กับคลิป
test('panelPick: เก็บ theme + หมวดของแถว (แผงเลือกคละ) · แผงเลือกหมวดเอง = ใช้หมวดของแผง', () => {
  const theme = { area: 'เปิดร้านใหม่', dhamma: 'ลูกค้าซื้อคุณค่า ไม่ได้ซื้อราคา' }
  const mix = panelPick({ title: 'ร้านชาริมท่า', key: 'ร้านชา ขายแพง', theme, genre: name('money') }, 'mix')
  assert.equal(mix.genre, name('money'))
  assert.deepEqual(mix.chosen, { title: 'ร้านชาริมท่า', key: 'ร้านชา ขายแพง', genre: name('money'), theme })
  // แถวใส่ชื่อหมวดเก่า → แปลงเป็นชื่อใหม่
  assert.equal(panelPick({ title: 'x', genre: 'หมวด 2 · ปรัชญาจีนโบราณ' }, 'mix').genre, name('mindset'))
  // แถวไม่มีหมวด/อ่านไม่ออก → หมวดของแผง
  assert.equal(panelPick({ title: 'x', genre: 'ไม่รู้' }, name('trade')).genre, name('trade'))
  assert.equal(panelPick({ title: 'x' }, 'mix').genre, 'mix')
  // ผู้ใช้เลือกหมวดเองในแผง → ใช้หมวดนั้น (รวมโหมดผู้เล่าเรื่อง)
  assert.equal(panelPick({ title: 'x', genre: name('money') }, name('self')).genre, name('self'))
  // theme รูปร่างเดิม { area, dhamma } — ค่าแปลกถูกตัดทิ้ง
  assert.deepEqual(panelPick({ title: 'x', theme: { area: 5, dhamma: 'ก', extra: 1 } }, 'mix').chosen.theme, { area: null, dhamma: 'ก' })
  assert.equal('theme' in panelPick({ title: 'x', theme: 'abc' }, 'mix').chosen, false)
})
test('แผงข้างส่ง theme และ genre ของแถว · bridge เขียนลง topics_scored.json ผ่าน panelPick', () => {
  const panel = read('extension/sidepanel.js')
  assert.match(panel, /theme: picked\?\.theme/)
  assert.match(panel, /rowGenre: picked\?\.genre/)
  const ui = read('bridge/ui.js')
  assert.match(ui, /panelPick\(/)
})
