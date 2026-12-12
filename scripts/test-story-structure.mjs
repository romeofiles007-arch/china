// โครงนิทานการค้า 8 จังหวะ · ของทุกชิ้นต้องได้ใช้ · เล่าแบบคนพูด ไม่ห้วน ไม่คล้องจอง ไม่ใช้คำวรรณคดี
//   node --test scripts/test-story-structure.mjs
// ผู้ใช้ (13 ธ.ค. 2026): "ไปกำหนดโครงสร้างการเล่าเรื่องแบบเนี้ยกับการสร้างเรื่องจีนได้ไหม เพราะรู้สึกว่าจีนก็มั่วอย่างนี้เหมือนกัน"
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import {
  scriptPrompt, BUSINESS_STRUCTURE, SETUP_PAYOFF, PLAIN_NARRATION, BUSINESS_EXAMPLE, ARCHAIC_WORDS, archaicWords, choppyScript,
  endsWithLesson, endsGeneric, tellsAsYou, estimateMinutes,
} from '../extension/prompts.js'

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8')
const BLUEPRINT = read('extension/VDO Concept.txt')
const promptFor = (category, language = 'th') => scriptPrompt(BLUEPRINT, 'จดหมายฉบับเดียวที่เปลี่ยนร้านขนมเปี๊ยะ', { language, targetMinutes: 1, profile: { category, self: { name: 'ทดสอบ' } }, engage: false })
const exampleText = BUSINESS_EXAMPLE.split(/\r?\n/).slice(1).join('\n')

// บทจริงบนเครื่องผลิตก่อนแก้ — ขลุ่ยโผล่มาตอนจบ "..." ทุกบรรทัด ประโยคเปรียบลอยๆ
const OLD_CHOPPY = `กลางลานหินสำนักเมฆหมอก... อวิ๋นหยางชนะติดต่อกันเจ็ดสิบครั้ง
เขากำดาบไม้แน่นจนมือสั่น... กลัวเสียสถิติไร้พ่าย
ศิษย์น้องท้าประลองอีกครั้ง... แต่เขากลับหยุดนิ่ง
ไม้ไผ่ลู่ลมเมื่อพายุพัด... แล้วเด้งกลับเมื่อลมสงบ
เขารู้แล้วว่า... ดาบไม้หนักเพราะใจยึดติด
เมื่อวางดาบไม้ลงบนพื้น... มือที่เคยเกร็งก็เริ่มผ่อนคลาย
เขาหยิบขลุ่ยไม้ไผ่ขึ้นมาเป่า... เสียงใสกังวานทั่วลานหิน
ดาบไม้ที่เคยวางอยู่ข้างตัว... กลายเป็นที่พิงของขลุ่ยไม้ไผ่พอดี`

test('3 หมวดธุรกิจ: ได้โครง 8 จังหวะ + ของต้องได้ใช้ + ภาษาพูด + ตัวอย่าง', () => {
  for (const id of ['trade', 'money', 'mindset']) {
    const p = promptFor(id)
    for (const rule of [BUSINESS_STRUCTURE, SETUP_PAYOFF, PLAIN_NARRATION, BUSINESS_EXAMPLE]) assert.ok(p.includes(rule), `${id}: ${rule.slice(0, 40)}`)
  }
})

test('โครง 8 จังหวะครบตามลำดับ · คลิป 1 นาทีรวบได้แต่ห้ามข้ามเฉลยกับผลลัพธ์', () => {
  const at = ['①', '②', '③', '④', '⑤', '⑥', '⑦', '⑧'].map((n) => BUSINESS_STRUCTURE.indexOf(n))
  assert.ok(at.every((i) => i >= 0), 'ต้องมีครบ 8 จังหวะ')
  assert.deepEqual([...at].sort((a, b) => a - b), at, 'เรียงตามลำดับ')
  assert.match(BUSINESS_STRUCTURE, /ห้ามข้าม ③ ④ ⑦ ⑧/)
  assert.match(BUSINESS_STRUCTURE, /ของสำคัญจาก ③ คือคำตอบ/)
  assert.match(BUSINESS_STRUCTURE, /ห้ามโชคช่วย/)
})

test('โหมดผู้เล่าเรื่อง (self) ไม่บังคับโครงนิทานการค้า แต่ยังใช้ภาษาพูด', () => {
  const p = promptFor('self')
  assert.ok(!p.includes(BUSINESS_STRUCTURE))
  assert.ok(!p.includes(BUSINESS_EXAMPLE))
  assert.ok(p.includes(PLAIN_NARRATION))
})

test('พากย์จีนได้โครงเรื่อง แต่ไม่ได้กฎคำไทยและตัวอย่างภาษาไทย', () => {
  const p = promptFor('trade', 'zh')
  assert.ok(p.includes(BUSINESS_STRUCTURE))
  assert.ok(!p.includes(PLAIN_NARRATION))
  assert.ok(!p.includes(BUSINESS_EXAMPLE))
})

test('ภาษาพูด: มีคำเชื่อม ห้ามคล้องจอง ห้ามคำวรรณคดี · บรรทัดเป็นประโยคพูดที่ครบความ', () => {
  assert.match(PLAIN_NARRATION, /เล่าต่อเนื่องแบบคนพูด/)
  assert.match(PLAIN_NARRATION, /แล้วก็ เลย ก็/)
  assert.match(PLAIN_NARRATION, /ห้ามแต่งให้คล้องจอง ห้ามเล่นคำ/)
  for (const w of ARCHAIC_WORDS) assert.ok(PLAIN_NARRATION.includes(w), w)
  const p = promptFor('trade')
  assert.match(p, /เป็นประโยคพูดที่ครบความ ไม่ห้วน/)
  assert.ok(!p.includes('ประโยคสั้น 6-14 คำ'))
  assert.ok(!/ประโยคสั้น\. ประโยคสั้น\./.test(BLUEPRINT), 'blueprint ต้องไม่สั่งให้เขียนห้วน')
  assert.match(BLUEPRINT, /ห้ามแต่งให้คล้องจองหรือเล่นคำ/)
  assert.match(BLUEPRINT, /โครงนิทานการค้า 8 จังหวะ/)
})

test('choppyScript จับบทที่มี "..." แทบทุกบรรทัด ไม่จับบทที่ใช้ "..." แค่ตอนเฉลย', () => {
  assert.equal(choppyScript(OLD_CHOPPY), true)
  assert.equal(choppyScript(exampleText), false)
  assert.equal(choppyScript('สั้น...\nสั้น...'), false, 'บทสั้นกว่า 6 บรรทัดไม่ตัดสิน')
})

test('archaicWords จับคำวรรณคดี ไม่จับคำปัจจุบัน', () => {
  assert.deepEqual(archaicWords('เหตุใดหกแคว้นจึงต้องอยู่ใต้อำนาจฉิน'), ['เหตุใด'])
  assert.deepEqual(archaicWords('ทำไมร้านถึงเงียบ แล้วก็ไม่มีใครมาซื้อ'), [])
})

test('ตัวอย่างผ่านตัวตรวจทุกตัว: ไม่ห้วน ไม่มีคำวรรณคดี ไม่มีข้อคิด ไม่พูดกับคนดู และมีเฉลย "ที่แท้"', () => {
  assert.deepEqual(archaicWords(exampleText), [])
  assert.equal(endsWithLesson(exampleText), false)
  assert.equal(endsGeneric(exampleText), false)
  assert.equal(tellsAsYou(exampleText), false)
  assert.match(exampleText, /ที่แท้/)
  // ของสำคัญ (แม่ค้าข้าวต้มดมน้ำมัน) ปูไว้แล้วกลับมาเป็นเฉลย · ตอนจบกลับไปที่โอ่งสามสิบใบจากต้นเรื่อง
  assert.ok((exampleText.match(/แม่ค้าข้าวต้ม/g) ?? []).length >= 2)
  assert.ok((exampleText.match(/โอ่ง/g) ?? []).length >= 2)
  assert.ok(estimateMinutes(exampleText, 150, 'calm') < 2.2)
})

test('autopilot สั่งเขียนใหม่เมื่อบทห้วนหรือใช้คำวรรณคดี (พากย์ไทย)', () => {
  const src = read('pipeline/autopilot.mjs')
  assert.match(src, /archaicWords\(text\)/)
  assert.match(src, /choppyScript\(text\)/)
})
