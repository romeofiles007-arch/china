// บทนิทานธุรกิจ — เล่าเรื่องก่อน แล้วปิดด้วยข้อคิดลงมือทำได้ 2–3 บรรทัด (Task 6 ของแผนนิทานธุรกิจ)
//   node --test scripts/test-business-script.mjs
// ผู้ใช้ (9 ธ.ค. 2026): แต่งนิทานพ่อค้าจีนโบราณ เอาแค่หลักคิดจากตำรา ไม่บอกชื่อตำรา และปิดด้วยข้อคิดสั้นๆ
// — ยกเลิกกติกา 20 พ.ย. 2026 ที่ห้ามปิดด้วยข้อคิด (STORY_ENDING / endsWithLesson ถูกลบ)
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { scriptPrompt, BUSINESS_ENDING, BUSINESS_PRINCIPLES, BUSINESS_SITUATIONS, CATEGORIES, tellsAsYou, endsGeneric, reviseLengthPrompt } from '../extension/prompts.js'
import { migrateProfile } from '../pipeline/lib/clip_profile.mjs'
import { BLUEPRINT_MARK } from '../pipeline/lib/prompts.mjs'
import { trimForWebWriter } from '../pipeline/lib/gemini_text.mjs'

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8')
const BLUEPRINT = read('extension/VDO Concept.txt')
// ชื่อหนังสือ/ผู้เขียนที่ห้ามโผล่ในข้อความที่ส่ง AI (ชุดเดียวกับ test-business-topics.mjs)
const BOOK_NAMES = /rich dad|atomic habits|kiyosaki|covey|carnegie|7 habits|cashflow quadrant|พ่อรวยสอนลูก|คิโยซากิ|โควีย์|คาร์เนกี|อะตอมมิก/i
// คำสั่งแนวเดิม (ห้ามปิดด้วยข้อคิด · เรื่องจีนวรรณกรรม) ที่ต้องไม่เหลือในคำสั่งเขียนบท
const OLD_STYLE = /ห้ามถอดข้อคิด|ไม่ถอดบทเรียน|สามก๊ก|ไซอิ๋ว|บู๊สง|ม่อจื๊อ|วรรณกรรมจีนคลาสสิก/

// Task 7 (Blueprint V7) ใช้ PROFILES ชุดนี้ต่อ — เก็บไว้เป็นค่าระดับบนสุด
const PROFILES = {
  trade: { category: 'trade' },
  money: { category: 'money' },
  mindset: { category: 'mindset' },
  self: { category: 'self', self: { name: 'ทดสอบ' } },
  oldResumed: migrateProfile({ category: 'sanguo', narration: 'history', figure: { name: 'ขงเบ้ง (จูกัดเหลียง)' } }),
}

const THEME = { area: BUSINESS_SITUATIONS[0].name, dhamma: BUSINESS_PRINCIPLES[0].name }
// Blueprint V7 เป็นนิทานธุรกิจแล้ว → ตรวจทั้ง prompt (Blueprint + ส่วนที่ scriptPrompt เติมต่อท้าย)
const promptOf = (profile, language, extra = {}) => {
  const p = scriptPrompt(BLUEPRINT, 'เถ้าแก่หลิวกับเหรียญอีแปะสามสิบอัน', { language, targetMinutes: 1, profile, theme: THEME, ...extra })
  assert.ok(p.startsWith(BLUEPRINT))
  return p
}

for (const [name, profile] of Object.entries(PROFILES)) {
  test(`prompt บท (${name}): มีข้อคิดปิดท้าย ไม่มีสไตล์จีนเดิม ไม่มีชื่อหนังสือ`, () => {
    for (const language of ['th', 'en', 'zh']) {
      for (const mood of ['off', 'happy']) {
        const p = promptOf({ ...profile, mood }, language)
        assert.ok(p.includes(BUSINESS_ENDING), `${language}: ต้องมีกฎตอนจบแบบข้อคิด`)
        assert.doesNotMatch(p, OLD_STYLE)
        assert.doesNotMatch(p, BOOK_NAMES)
        assert.match(p, /หลักธุรกิจแกนของคลิปนี้/)
        assert.match(p, /สถานการณ์ของคลิปนี้/)
      }
    }
  })
}

test('prompt บท: หมวดธุรกิจใช้สไตล์นิทานธุรกิจ · self ใช้สไตล์ผู้เล่าเรื่อง', () => {
  for (const language of ['th', 'en', 'zh']) {
    for (const cat of ['trade', 'money', 'mindset']) {
      const p = promptOf(PROFILES[cat], language)
      assert.match(p, /สไตล์บท — นิทานธุรกิจจีนโบราณ/)
      assert.match(p, /เล่าแบบนักเล่านิทานในร้านน้ำชา มีจังหวะ ชวนติดตาม/)
      assert.doesNotMatch(p, /เจ้าของช่องเล่านิทานธุรกิจด้วยตัวเอง/)
    }
    const self = promptOf(PROFILES.self, language)
    assert.match(self, /เจ้าของช่องเล่านิทานธุรกิจด้วยตัวเอง/)
    assert.doesNotMatch(self, /สไตล์บท — นิทานธุรกิจจีนโบราณ/)
    assert.doesNotMatch(self, /เล่าแบบนักเล่านิทานในร้านน้ำชา/)
  }
  // ไม่มีโปรไฟล์ (บทจากแผงข้างแบบไม่รู้หมวด) ก็ยังเป็นนิทานธุรกิจ
  assert.match(promptOf(null, 'th'), /สไตล์บท — นิทานธุรกิจจีนโบราณ/)
})

test('prompt บท: บุรุษที่ 3 ยกเว้นช่วงข้อคิดปิดท้าย', () => {
  assert.match(promptOf(PROFILES.trade, 'th'), /"คุณ" ได้เฉพาะ[^\n]*ข้อคิดปิดท้าย/)
  assert.match(promptOf(PROFILES.trade, 'en'), /"you" only[^\n]*closing takeaway/)
  assert.match(promptOf(PROFILES.trade, 'zh'), /"你" ได้เฉพาะ[^\n]*ข้อคิดปิดท้าย/)
})

test('กฎตอนจบ: ข้อคิด 2–3 บรรทัด ลงมือทำได้ ห้ามชื่อหนังสือ', () => {
  assert.match(BUSINESS_ENDING, /2–3 บรรทัด/)
  assert.match(BUSINESS_ENDING, /ลงมือทำได้/)
  assert.match(BUSINESS_ENDING, /ห้ามเอ่ยชื่อหนังสือหรือผู้เขียน/)
  assert.doesNotMatch(BUSINESS_ENDING, BOOK_NAMES)
})

test('กฎตอนจบ: มีตัวอย่างดี/ห้าม ห้ามยาวกว่าเรื่อง ห้ามแนะนำการลงทุนเจาะจง', () => {
  assert.match(BUSINESS_ENDING, /ความพยายามอยู่ที่ไหน/) // ตัวอย่างข้อคิดลอยๆ ที่ห้าม
  assert.match(BUSINESS_ENDING, /ถ้าคุณ/) // ตัวอย่างข้อคิดที่ดี
  assert.match(BUSINESS_ENDING, /ห้ามยาวกว่าเรื่อง/)
  for (const re of [/หุ้น/, /คริปโต/, /ผลตอบแทน/, /กู้/]) assert.match(BUSINESS_ENDING, re)
  assert.match(BUSINESS_ENDING, /เหนือกติกาบุรุษที่ 3/)
})

test('tellsAsYou ไม่นับ 5 บรรทัดท้าย (ข้อคิด 3 + ชวนคุย 2)', () => {
  const story = ['เถ้าแก่หลิวนับเหรียญอีแปะ', 'เหลือสามสิบอัน', 'ค่าเช่าต้องจ่ายพรุ่งนี้', 'เขาตัดสินใจแจกชาฟรี']
  const tail = ['ถ้าคุณขายของออนไลน์', 'ลองดูว่าลูกค้าคนไหนหายไปสามเดือน', 'แล้วทักเขาก่อนวันนี้', 'คุณเคยลองแบบนี้ไหม', 'เล่าให้ฟังหน่อยนะครับ']
  assert.equal(tellsAsYou([...story, ...tail].join('\n')), false)
  // ข้อคิดที่หันมาพูดกับคนดูทุกบรรทัด ก็ยังไม่นับ
  assert.equal(tellsAsYou([...story, 'คุณขายของออนไลน์ใช่ไหม', 'คุณลองเปิดดูรายชื่อลูกค้าเก่า', 'คุณทักคนที่หายไปก่อน', 'คุณเคยลองไหม', 'คุณเล่าให้ฟังหน่อย'].join('\n')), false)
  // แต่เนื้อเรื่องที่ให้ "คุณ" เป็นตัวละคร ยังจับได้
  const youStory = ['คุณเปิดร้านชาริมท่าเรือ', 'คุณนับเหรียญได้สามสิบอัน', 'คุณมองร้านข้างๆ', 'คุณตัดสินใจแจกชาฟรี', 'เช้าวันต่อมา']
  assert.equal(tellsAsYou([...youStory, ...tail].join('\n')), true)
})

test('endsGeneric ไม่จับข้อคิดปกติที่ขึ้นต้น "ถ้าคุณ…" / "ลองดู…" แต่ยังจับ "บางครั้ง…"', () => {
  const story = 'เถ้าแก่หลิวรินชาถ้วยสุดท้าย\nเช้าวันต่อมา ลูกค้าต่อคิวยาวถึงท่าเรือ'
  assert.equal(endsGeneric(`${story}\nชาฟรีถ้วยเดียว ซื้อลูกค้าประจำได้ทั้งตลาด\nถ้าคุณขายของออนไลน์\nลองดูว่าลูกค้าคนไหนหายไปสามเดือน`), false)
  assert.equal(endsGeneric(`${story}\nลองดูว่าของชิ้นไหนในร้านคุณ ให้ลูกค้าลองฟรีได้\nแล้วเริ่มพรุ่งนี้เช้า`), false)
  assert.equal(endsGeneric(`${story}\nบางครั้ง... การให้ก็คือการได้`), true)
})

test('endsGeneric ดู 5 บรรทัดท้าย (ข้อคิด 3 + ชวนคุย 2) · "บางที…" ที่ลงมือทำได้ไม่นับ', () => {
  const story = 'เถ้าแก่หลิวรินชาถ้วยสุดท้าย\nเช้าวันต่อมา ลูกค้าต่อคิวยาวถึงท่าเรือ\nเงินในลิ้นชักกลับมาเต็ม'
  const engage = 'ถ้าเป็นคุณ จะแจกก่อนไหม?\nเล่าให้ฟังในคอมเมนต์หน่อย'
  // คำเปิดลอยๆ อยู่บรรทัดแรกของข้อคิด 3 บรรทัด ตามด้วยชวนคุย 2 บรรทัด — ต้องจับได้
  assert.equal(endsGeneric(`${story}\nบางครั้ง... การให้ก็คือการได้\nลองเปิดดูรายชื่อลูกค้าเก่า\nแล้วทักเขาก่อนวันนี้\n${engage}`), true)
  // "บางที…" ที่บอกสิ่งที่ทำได้จริง ไม่ใช่คำปิดลอยๆ
  assert.equal(endsGeneric(`${story}\nบางทีร้านคุณก็ต้องการแค่ของให้ลองฟรีสักชิ้น\nลองเลือกมาหนึ่งอย่าง\nแล้วเริ่มพรุ่งนี้เช้า\n${engage}`), false)
})

test('Blueprint V7: ป้ายรุ่น หัวข้อที่ตัวตัด Gemini ใช้ ขนาด', () => {
  assert.ok(BLUEPRINT.includes(BLUEPRINT_MARK))
  assert.equal(BLUEPRINT_MARK, 'V7 นิทานธุรกิจจีนโบราณ')
  assert.ok(BLUEPRINT.includes('### OUTPUT 4 —') && BLUEPRINT.includes('## 4. สูตร Hook'))
  assert.ok(BLUEPRINT.length <= 29110, `ยาว ${BLUEPRINT.length}`)
  assert.doesNotMatch(BLUEPRINT, /สามก๊ก|ขงเบ้ง|ไซอิ๋ว|จอมยุทธ์|ซ้องกั๋ง|ปรัชญาจีน|ถอดข้อคิด/)
  assert.doesNotMatch(BLUEPRINT, BOOK_NAMES)
  assert.match(BLUEPRINT, /ไม่การันตีผลตอบแทน/)
  assert.match(BLUEPRINT, /ไม่มีเลือด|ห้ามเลือด/)
})

test('Blueprint V7: กฎหมวด 1–3 ตรงกับชื่อหมวดใน prompts.js · กฎลิขสิทธิ์ตำรา · กฎการเงิน · STAGE 2 ปิดด้วยข้อคิด', () => {
  for (const c of CATEGORIES.filter((x) => !x.exclusive)) {
    const n = c.name.match(/\d/)[0]
    assert.ok(BLUEPRINT.includes(c.name), `ต้องมีชื่อหมวด ${c.name}`)
    assert.match(BLUEPRINT, new RegExp(`\\*\\*กฎหมวด ${n} — `), `ต้องมีกฎหมวด ${n}`)
  }
  assert.match(BLUEPRINT, /ลิขสิทธิ์ตำรา/)
  assert.match(BLUEPRINT, /ห้ามเอ่ยชื่อหนังสือหรือผู้เขียน/)
  assert.match(BLUEPRINT, /ไม่แนะนำหุ้น/)
  assert.match(BLUEPRINT, /ไม่ชวนกู้/)
  const stage2 = BLUEPRINT.slice(BLUEPRINT.indexOf('### STAGE 2'), BLUEPRINT.indexOf('## 3. OUTPUT'))
  assert.match(stage2, /ตอนจบของบท/)
  assert.match(stage2, /ข้อคิด 2–3 บรรทัด/)
  assert.doesNotMatch(BLUEPRINT, /ไม่สรุปบทเรียน|ไม่บอกวิธีเอาไปใช้|ไม่โยงชีวิตคนยุคนี้/)
  // ภาพ: ฉาก/พร็อพการค้า
  for (const prop of ['ลูกคิด', 'ตาชั่ง', 'อีแปะ', 'ถุงเงิน', 'ป้ายร้าน', 'ท่าเรือ', 'โรงเตี๊ยม']) assert.ok(BLUEPRINT.includes(prop), prop)
  assert.match(BLUEPRINT, /abacus/)
})

test('prompt บททุกหมวดหลังตัดสำหรับ Gemini เว็บ ≤ 32,500 ตัวอักษร', () => {
  for (const profile of Object.values(PROFILES)) for (const language of ['th', 'en', 'zh']) {
    const n = trimForWebWriter(scriptPrompt(BLUEPRINT, 'ชื่อเรื่องทดสอบที่ยาวพอประมาณสำหรับวัดขนาด', { language, targetMinutes: 3, profile })).length
    assert.ok(n <= 32500, `${profile.category}/${language} ยาว ${n}`)
  }
})

test('BUSINESS_ENDING: โหมดผู้เล่าเรื่องใช้ ผม/คุณ ตลอด · ตัวอย่างเป็นแค่แนว คละหมวด · ไม่อ้าง Blueprint เก่า', () => {
  assert.match(BUSINESS_ENDING, /โหมดผู้เล่าเรื่อง[^\n]*"ผม"[^\n]*"คุณ"[^\n]*ตลอดทั้งบท/)
  assert.match(BUSINESS_ENDING, /ตัวอย่าง[^\n]*เป็นแค่แนว[^\n]*หลัก[^\n]*คนดู/)
  assert.match(BUSINESS_ENDING, /ออม|เงินเก็บ/) // ตัวอย่างหมวดเงิน
  assert.match(BUSINESS_ENDING, /นิสัย|ทุกเช้า/) // ตัวอย่างหมวดวิธีคิด
  assert.doesNotMatch(BUSINESS_ENDING, /ข้อความเก่าใน Blueprint/)
})

test('BUSINESS_STYLE ไม่ยกเรื่องของหนังสือเล่มใดเป็นตัวอย่างห้าม', () => {
  const p = promptOf(PROFILES.trade, 'th')
  assert.doesNotMatch(p, /พ่อสองคน/)
  assert.match(p, /เรื่องเล่าหรือตัวอย่างที่เป็นเอกลักษณ์ของหนังสือต้นทาง/)
})

test('ปรับความยาว: หัวคำสั่งเป็นนิทานธุรกิจ ไม่ใช่คลิปตำนาน', () => {
  const p = reviseLengthPrompt('th', { minutes: 2, target: 1, draft: 'เถ้าแก่หลิวรินชา' })
  assert.doesNotMatch(p, /คลิปตำนาน/)
  assert.match(p, /นิทานธุรกิจ/)
})

test('autopilot ไม่สั่งเขียนใหม่เพราะมีข้อคิดแล้ว', () => {
  assert.doesNotMatch(read('pipeline/autopilot.mjs'), /endsWithLesson/)
  assert.doesNotMatch(read('pipeline/lib/prompts.mjs'), /endsWithLesson/)
})

// ผู้ใช้ (10 ธ.ค. 2026) อ่านบทคลิปแรกบน 24hrs: "ไม่ค่อยเฉียบคม แถมย้อนแย้ง" — ขึ้นราคาสามเท่าแล้วทิ้ง · คำคมกลางเรื่อง · สำเร็จง่าย · ข้อคิดบรรทัดแรกเล่าเรื่องซ้ำ · ใช้ชื่อในตัวอย่าง
test('BUSINESS_ENDING: ตรวจตรรกะเรื่องก่อนส่ง 5 ข้อ · ข้อคิดบรรทัดแรกต้องคม ไม่เล่าเรื่องซ้ำ', () => {
  assert.match(BUSINESS_ENDING, /ตรรกะของเรื่อง — ตรวจบทเองก่อนส่ง/)
  assert.match(BUSINESS_ENDING, /ห้ามโยนการกระทำแล้วทิ้ง/)
  assert.match(BUSINESS_ENDING, /เหตุและผลเป็นไปได้จริง/)
  assert.match(BUSINESS_ENDING, /บททดสอบอีกอย่างน้อยหนึ่งครั้ง/)
  assert.match(BUSINESS_ENDING, /ห้ามตัวละครพูดคำคมสรุปหลักคิด/)
  assert.match(BUSINESS_ENDING, /บรรทัดแรกคือหลักคิดของเรื่องในประโยคเดียวที่คม/)
  for (const p of Object.values(PROFILES)) for (const lang of ['th', 'en', 'zh']) assert.match(promptOf(p, lang), /ตรรกะของเรื่อง/)
})

test('ชื่อตัวละครคิดใหม่ทุกคลิป ไม่ใช้ชื่อในตัวอย่าง', () => {
  const p = promptOf(PROFILES.trade, 'th')
  assert.match(p, /ห้ามใช้ เถ้าแก่หลิว ป้าเหมย อาเฮง/)
  assert.match(BLUEPRINT, /คิดใหม่ทุกคลิป/)
})
