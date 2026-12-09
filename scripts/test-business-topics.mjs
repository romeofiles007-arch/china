// พ่อค้าจริงแทนบุคคลจีนเดิม + โควตาบุคคลจริง + กระจายเรื่อง (Task 3 ของแผนนิทานธุรกิจ)
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { FIGURES, figureInTitle, spreadRule, pickVaried, topicsPrompt, genreRule } from '../extension/prompts.js'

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
