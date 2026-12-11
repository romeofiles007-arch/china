// บทต้องมีแก่นและมีจังหวะให้ติดตาม — มีปม เดิมพัน อุปสรรค รายละเอียดการค้า จุดพลิก · ตัวเอกมีชื่อ ไม่ใช่ "คุณ"
//   node --test scripts/test-story-craft.mjs
// ผู้ใช้ (21 พ.ย. 2026): "คอนเทนต์สาระน้อยเกินไป ไม่มีแก่นสาร ไม่มีจังหวะที่ให้ติดตาม"
// 9 ธ.ค. 2026: เปลี่ยนเป็นนิทานธุรกิจ — ปิดด้วยข้อคิด 2–3 บรรทัดที่พูดกับ "คุณ" ได้ (tellsAsYou ไม่นับ 5 บรรทัดท้าย)
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { scriptPrompt, STORY_CRAFT, endsGeneric, tellsAsYou, moodRule, reviseLengthPrompt } from '../extension/prompts.js'

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8')
const BLUEPRINT = read('extension/VDO Concept.txt')

const PROFILES = {
  trade: { category: 'trade' },
  money: { category: 'money' },
  mindset: { category: 'mindset' },
  self: { category: 'self', self: { name: 'ทดสอบ' } },
}

for (const [name, profile] of Object.entries(PROFILES)) {
  test(`คำสั่งเขียนบท (${name}): มีหัวใจของบท`, () => {
    for (const mood of ['off', 'happy']) {
      const prompt = scriptPrompt(BLUEPRINT, 'เถ้าแก่หลิวแจกชาฟรีทั้งที่เงินเหลือสามสิบอีแปะ', { language: 'th', targetMinutes: 1, profile: { ...profile, mood }, engage: false })
      assert.ok(prompt.includes(STORY_CRAFT), 'ต้องมีหัวใจของบท')
      // ต้นเหตุเดิม: แนวเพิ่มความสุขห้ามตั้งปม · หมวดนิทาน/ปราชญ์ใช้ "คุณ" เป็นตัวเอก
      assert.ok(!prompt.includes('ไม่ตั้งปัญหาก่อนแล้วค่อยแก้'), 'แนวเพิ่มความสุขต้องไม่ห้ามปม')
      assert.ok(!prompt.includes('บุรุษที่ 2 ตลอด'), 'ห้ามสั่งให้เล่าบุรุษที่ 2 ทั้งเรื่อง')
    }
  })
}

test('หัวใจของบท: ปม เดิมพัน อุปสรรค รายละเอียดการค้า จุดพลิก (ไม่มีข้อคิดปิดท้าย — 11 ธ.ค. 2026)', () => {
  for (const re of [/ปมภายใน 3 บรรทัดแรก/, /เดิมพัน/, /อุปสรรคหนักขึ้น/, /รายละเอียดการค้าที่เห็นภาพ: ราคา ต้นทุน กำไร จำนวนลูกค้า สินค้า ตาชั่ง ลูกคิด/, /จุดพลิก/, /ทิ้งคำถามค้าง/, /ผลลัพธ์ต้องครบ/]) assert.match(STORY_CRAFT, re)
  assert.doesNotMatch(STORY_CRAFT, /ข้อคิดปิดท้าย/)
  // ตัวอย่างจากเรื่องจีนเดิมต้องไม่เหลือ (เรื่องแต่งขึ้นเอง ไม่มีฉากเด็ดของเรื่องดังให้ยึด)
  assert.doesNotMatch(STORY_CRAFT, /บู๊สง|ม่อจื๊อ|วรรณกรรม|ฉากเด็ดต้องอยู่ครบ/)
  assert.match(moodRule('happy', 'script'), /ต้องมีปม/)
})

test('ปรับความยาว: ไม่ยืดด้วยคำสอนหรือชีวิตคนยุคนี้', () => {
  const longer = reviseLengthPrompt('th', { minutes: 0.5, target: 1, pace: 'calm' })
  assert.ok(!/ตัวอย่างในชีวิตจริง|วิธีปฏิบัติ/.test(longer))
  assert.match(longer, /ฉากเด็ด/)
})

// ข้อคิดปิดท้าย 3 บรรทัด + ชวนคุย 2 บรรทัด (แนวนิทานธุรกิจ) — พูดกับ "คุณ" ได้ ไม่นับ
const TAKEAWAY = ['ถ้าคุณขายของออนไลน์', 'ลองดูว่าลูกค้าคนไหนหายไปสามเดือน', 'แล้วทักเขาก่อนวันนี้', 'ถ้าเป็นคุณ จะแจกก่อนไหม?', 'เล่าให้ฟังในคอมเมนต์หน่อย']

// บทจริงจากเครื่องผลิต 21 พ.ย. 2026
const YOU_STORY = `เช้าวันนั้น... ลานประลองเต็มไปด้วยเสียงหัวเราะ
คุณยืนอยู่กลางลาน ด้วยรอยยิ้มบางๆ
จอมยุทธ์รอบข้างต่างชักดาบโชว์ฝีมือ
แต่คุณกลับยืนนิ่ง ไม่แม้แต่จะขยับมือ
เสียงหัวเราะดังขึ้น บางคนล้อว่าคุณลืมวิชาดาบแล้ว
คุณเพียงมองดอกไม้เล็กๆ ที่ปลิวผ่านปลายเท้า
กรรมการยกมือให้คุณเป็นผู้ชนะ
ก่อนเดินกลับไปเก็บดอกไม้ดอกเดิม
เพราะรอยยิ้มของคุณ... ไม่เคยต้องรอเสียงปรบมือ`

const NAMED_STORY = `ฝนตกหนักหน้าประตูเมืองซ่ง
ชายในชุดผ้าหยาบยืนเปียกปอนอยู่หน้าประตู
ยามเฝ้าประตูโบกมือไล่ ไม่ให้เข้าไปหลบฝน
ไม่มีใครรู้ว่า... เขาเพิ่งช่วยเมืองนี้ไว้ทั้งเมือง
สิบวันก่อน ม่อจื๊อได้ข่าวว่าแคว้นฉู่จะยกทัพมาตีซ่ง
ถ้าเป็นคุณ จะเดินไปห้ามกองทัพด้วยมือเปล่าไหม?
เขาเดินสิบวันสิบคืน จนรองเท้าขาด
คุณธรรมของเขาไม่ได้อยู่ในคำพูด
ม่อจื๊อปลดเข็มขัด วางเป็นกำแพงเมืองบนโต๊ะ
ยามคนนั้น... ไม่เคยรู้เลยว่าไล่ใครไปจากประตู
ถ้าเป็นคุณ จะยกโทษให้ยามคนนั้นไหม?
เล่าให้ฟังในคอมเมนต์หน่อย`

test('จับบทที่ให้ "คุณ" เป็นตัวละคร', () => {
  // บทใหม่ปิดด้วยข้อคิด + ชวนคุย 5 บรรทัด — เนื้อเรื่องที่ให้ "คุณ" เป็นตัวละครยังต้องจับได้
  assert.equal(tellsAsYou([YOU_STORY, ...TAKEAWAY].join('\n')), true)
  // ถามคนดู 1 ครั้งกลางเรื่อง + คำว่า "คุณธรรม" + ประโยคชวนคุยท้ายบท ไม่นับ
  assert.equal(tellsAsYou(NAMED_STORY), false)
  assert.equal(tellsAsYou([NAMED_STORY, ...TAKEAWAY].join('\n')), false)
  assert.equal(tellsAsYou('You stand in the arena.\nYou smile.\nYou wait.\nYou bow.\nThe end.\nIf you sell online,\ncheck who stopped buying.\nMessage them today.\nWould you try it?\nTell us below.'), true)
})

test('จับประโยคปิดลอยๆ ที่ใช้กับเรื่องไหนก็ได้', () => {
  assert.equal(endsGeneric('ม่อจื๊อเดินกลับบ้าน\nบางครั้ง... ชัยชนะก็ไม่ต้องมีสนามรบ'), true)
  assert.equal(endsGeneric('เนินเขาเงียบลง\nบางครั้ง... เสียงในป่าก็บอกเรื่องราวมากมาย\nถ้าเป็นคุณ จะขึ้นเขาไหม?'), true)
  assert.equal(endsGeneric(NAMED_STORY), false)
  // "บางครั้ง" กลางเรื่องไม่นับ (ดู 5 บรรทัดท้าย = ข้อคิด 3 + ชวนคุย 2)
  assert.equal(endsGeneric('บางครั้งเขาก็ตีเหล็กจนดึก\nคืนนั้นดาบเล่มนั้นเสร็จ\nเขาวางมันไว้หน้าประตู\nแล้วไม่เคยกลับมาอีกเลย\nร้านตีเหล็กนั้นยังเปิดอยู่จนทุกวันนี้\nลูกค้าเดินเข้ามาทุกเช้า'), false)
})

test('autopilot ขอเขียนใหม่เมื่อตัวเอกเป็น "คุณ" หรือปิดลอยๆ (รอบสุดท้ายยอมรับ)', () => {
  const src = read('pipeline/autopilot.mjs')
  assert.match(src, /tellsAsYou\(text\) && attempt < 3/)
  assert.match(src, /endsGeneric\(text\) && attempt < 3/)
})
