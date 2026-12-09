// พ่อค้าจริงแทนบุคคลจีนเดิม + โควตาบุคคลจริง + กระจายเรื่อง (Task 3 ของแผนนิทานธุรกิจ)
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { FIGURES, figureInTitle, spreadRule, pickVaried, topicsPrompt, genreRule, BUSINESS_PRINCIPLES, BUSINESS_SITUATIONS, ANGLES, pickThemes, scoredTopicsPrompt, parseScoredTopics, situationOf } from '../extension/prompts.js'

test('FIGURES เป็นพ่อค้า ไม่มีบุคคลจีนเดิม', () => {
  assert.ok(FIGURES.length >= 3)
  for (const f of FIGURES) { assert.ok(['trade', 'money', 'mindset'].includes(f.cat)); assert.equal(f.work, undefined) }
  assert.equal(figureInTitle('ขงเบ้งยืมลูกธนู'), null)
})
test('genreRule: ตัวเอกแต่งขึ้นเป็นหลัก บุคคลจริงไม่เกิน 1 ข้อ', () => {
  const p = topicsPrompt('BP', { genre: 'mix' })
  assert.match(p, /ไม่เกิน 1 ข้อ/)
  assert.doesNotMatch(p, /เลือกจากรายชื่อนี้เท่านั้น|สามก๊ก|ไซอิ๋ว|วรรณกรรม/)
})
test('genreRule รับลำดับหมวดจากข้างนอกได้', () => {
  const trade = 'หมวด 1 · ค้าขายและการตลาด'
  const p = genreRule('mix', [trade, trade, trade, trade, trade])
  assert.match(p, /1\. หมวด 1 · ค้าขายและการตลาด/)
  assert.doesNotMatch(p, /หมวด 2 · เงิน/)
})
test('หมวดเฉพาะผู้เล่าเรื่อง ไม่มีรายชื่อบุคคล', () => {
  const p = genreRule('ผู้เล่าเรื่อง (ตัวเราเอง)')
  assert.doesNotMatch(p, /ไม่เกิน 1 ข้อ/)
})
test('spreadRule ห้ามบุคคลที่เพิ่งใช้ · ไม่มีบุคคล = ว่าง', () => {
  const name = FIGURES[0].aka[0]
  assert.match(spreadRule([`${name}กับเงินก้อนสุดท้าย`]), new RegExp(FIGURES[0].name.replace(/[()]/g, '\\$&')))
  assert.equal(spreadRule(['เถ้าแก่หลิวกับร้านชา', 'ป้าเหมยขายผ้า']), '')
})
test('spreadRule ห้ามบุคคลที่ใช้ซ้ำ ≥2 ครั้งใน 30 คลิป', () => {
  const name = FIGURES[0].aka[0]
  const filler = ['เถ้าแก่หลิวกับร้านชา', 'ป้าเหมยขายผ้า', 'อาเฮงเปิดโรงจำนำ']
  const rule = spreadRule([...filler, `${name}ขายเกลือ`, `${name}คืนเงิน`])
  assert.match(rule, /ห้ามใช้ซ้ำ/)
  assert.ok(rule.includes('(2 คลิป)'))
  assert.ok(!/ไซอิ๋ว|สามก๊ก|วรรณกรรม/.test(rule))
})
test('pickVaried หักคะแนนคนเดิม ไม่ตัดข้อทิ้ง', () => {
  const t = [{ title: `${FIGURES[0].aka[0]}ขายเกลือ`, score: 90 }, { title: 'อาเฮงเปิดโรงจำนำ', score: 80 }]
  assert.deepEqual(pickVaried(t, [`${FIGURES[0].aka[0]}คืนเงิน`]).map((x) => x.score), [80, 90])
})

// ===== Task 4: หลักธุรกิจ สถานการณ์ และ prompt หัวข้อ =====
const BOOK_NAMES = /rich dad|atomic habits|kiyosaki|covey|carnegie|7 habits|cashflow quadrant|พ่อรวยสอนลูก|คิโยซากิ|โควีย์|คาร์เนกี|อะตอมมิก/i

test('หลักธุรกิจครบทุกหมวด ไม่มีชื่อหนังสือ/ผู้เขียน', () => {
  for (const cat of ['trade', 'money', 'mindset']) assert.ok(BUSINESS_PRINCIPLES.filter((p) => p.cat === cat).length >= 10, cat)
  assert.ok(BUSINESS_PRINCIPLES.length >= 40 && BUSINESS_PRINCIPLES.length <= 50)
  const all = JSON.stringify([BUSINESS_PRINCIPLES, BUSINESS_SITUATIONS, ANGLES])
  assert.doesNotMatch(all, BOOK_NAMES)
})
test('pickThemes เลือกหลักตรงหมวดของแต่ละข้อ ไม่ซ้ำ', () => {
  const t = pickThemes(5, [], ['money', 'money', 'trade', 'mindset', 'trade'])
  const cat = (name) => BUSINESS_PRINCIPLES.find((p) => p.name === name).cat
  assert.deepEqual(t.map((x) => cat(x.dhamma)), ['money', 'money', 'trade', 'mindset', 'trade'])
  assert.equal(new Set(t.map((x) => x.dhamma)).size, 5)
})
test('pickThemes ครบ 5 เสมอ — self ไม่มีหลักผูก / หลักของหมวดถูกใช้หมดแล้ว', () => {
  assert.equal(pickThemes(5, [], Array(5).fill('self')).filter((x) => x.area && x.dhamma).length, 5)
  const usedAllMoney = BUSINESS_PRINCIPLES.filter((p) => p.cat === 'money').map((p) => ({ dhamma: p.name }))
  assert.equal(pickThemes(5, usedAllMoney, Array(5).fill('money')).filter((x) => x.dhamma).length, 5)
})
test('prompt หัวข้อ: นิทานธุรกิจ สถานการณ์/หลักธุรกิจแกน คะแนน Search แนวธุรกิจ', () => {
  const p = scoredTopicsPrompt('BP', { genre: 'mix', recent: [] })
  assert.match(p, /นิทานธุรกิจจีนโบราณ/)
  assert.match(p, /สถานการณ์ \/ หลักธุรกิจแกน/)
  assert.doesNotMatch(p, /ซีรีส์จีน|เทศกาลจีน|ด้านชีวิต|หลักคิดแกน/)
  assert.doesNotMatch(p, BOOK_NAMES)
  assert.doesNotMatch(p, /GENRE CATALOG/)
  assert.match(p, /Genre = ชื่อหมวด/)
})
test('situationOf เดาสถานการณ์จากชื่อเรื่อง · parseScoredTopics อ่านคอลัมน์สถานการณ์/หลักธุรกิจ', () => {
  assert.ok(BUSINESS_SITUATIONS.length >= 18)
  const s = BUSINESS_SITUATIONS[0]
  assert.equal(situationOf(`เรื่อง${s.keys[0]}ของเถ้าแก่`), s.name)
  assert.equal(situationOf('ซาลาเปา'), null)
  const sit = BUSINESS_SITUATIONS[1].name
  const pr = BUSINESS_PRINCIPLES[0].name
  const rows = parseScoredTopics(`| # | Video Title | Genre | สถานการณ์ / หลักธุรกิจ | Hook | Search | Visual | Score | Why |
|---|---|---|---|---|---|---|---|---|
| 1 | เถ้าแก่หลิวกับร้านชา | หมวด 1 · ค้าขายและการตลาด | ${sit} / ${pr} | 8 | 7 | 8 | 80 | ดี |`)
  assert.deepEqual(rows[0].theme, { area: sit, dhamma: pr })
})
