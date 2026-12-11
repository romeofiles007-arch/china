// บทนิทานธุรกิจ — เล่าเรื่องจนจบ ไม่มีประโยคปิดท้าย (Task 6 ของแผนนิทานธุรกิจ)
//   node --test scripts/test-business-script.mjs
// ผู้ใช้ (9 ธ.ค. 2026): แต่งนิทานพ่อค้าจีนโบราณ เอาแค่หลักคิดจากตำรา ไม่บอกชื่อตำรา
// ผู้ใช้ (11 ธ.ค. 2026): "ไม่ต้องมีประโยคปิดท้ายแล้ว มันดูแปลกมาก" — ยกเลิกข้อคิดปิดท้าย 2–3 บรรทัดของ 9 ธ.ค.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { scriptPrompt, BUSINESS_ENDING, STORY_CRAFT, BUSINESS_PRINCIPLES, BUSINESS_SITUATIONS, CATEGORIES, tellsAsYou, endsGeneric, endsWithLesson, stripLessonTail, reviseLengthPrompt } from '../extension/prompts.js'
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
  test(`prompt บท (${name}): มีกฎจบที่เรื่อง ไม่มีสไตล์จีนเดิม ไม่มีชื่อหนังสือ`, () => {
    for (const language of ['th', 'en', 'zh']) {
      for (const mood of ['off', 'happy']) {
        const p = promptOf({ ...profile, mood }, language)
        assert.ok(p.includes(BUSINESS_ENDING), `${language}: ต้องมีกฎตอนจบ`)
        assert.doesNotMatch(p, /ปิดด้วยข้อคิด 2–3 บรรทัด|ข้อคิดปิดท้ายพูดถึงหลักนี้|ใช้ "คุณ" ได้เฉพาะในข้อคิด|closing takeaway/)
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

test('prompt บท: บุรุษที่ 3 ห้ามหันมาพูดกับคนดู (ไม่มีช่วงข้อคิดแล้ว)', () => {
  assert.match(promptOf(PROFILES.trade, 'th'), /ห้ามหันมาพูดกับคนดู/)
  assert.match(promptOf(PROFILES.trade, 'en'), /never address the viewer/)
  assert.match(promptOf(PROFILES.trade, 'zh'), /ห้ามหันมาพูดกับคนดู/)
})

test('กฎตอนจบ: จบที่เหตุการณ์ในเรื่อง ไม่มีข้อคิด ไม่พูดกับคนดู · ห้ามชื่อหนังสือ · ห้ามแนะนำการลงทุน', () => {
  assert.match(BUSINESS_ENDING, /ไม่มีประโยคปิดท้าย/)
  assert.match(BUSINESS_ENDING, /บรรทัดสุดท้ายของบทต้องเป็นเหตุการณ์หรือภาพในเรื่อง/)
  assert.match(BUSINESS_ENDING, /ห้ามหันมาพูดกับคนดู/)
  assert.match(BUSINESS_ENDING, /สัปดาห์นี้ลอง/) // ตัวอย่างที่ห้าม จากบทจริง 11 ธ.ค.
  assert.doesNotMatch(BUSINESS_ENDING, /2–3 บรรทัด|ลงมือทำได้|ตัวอย่างที่ดี/)
  assert.match(BUSINESS_ENDING, /ห้ามเอ่ยชื่อหนังสือหรือผู้เขียน/)
  assert.doesNotMatch(BUSINESS_ENDING, BOOK_NAMES)
  for (const re of [/หุ้น/, /คริปโต/, /ผลตอบแทน/, /กู้/]) assert.match(BUSINESS_ENDING, re)
  // ไม่มีตัวอย่างประโยคปิดให้ลอก (ดู story-scripts-need-tension)
  assert.doesNotMatch(BUSINESS_ENDING, /ตัวอย่าง(ที่ดี)?[^\n]*เป็นแค่แนว/)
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

test('endsGeneric ยังจับ "บางครั้ง…" ท้ายบท', () => {
  const story = 'เถ้าแก่หลิวรินชาถ้วยสุดท้าย\nเช้าวันต่อมา ลูกค้าต่อคิวยาวถึงท่าเรือ'
  assert.equal(endsGeneric(`${story}\nบางครั้ง... การให้ก็คือการได้`), true)
  assert.equal(endsGeneric(`${story}\nเงินในลิ้นชักกลับมาเต็มอีกครั้ง`), false)
})

// บทจริงบน 24hrs (11 ธ.ค. 2026) — สองบรรทัดท้ายคือข้อคิดที่ผู้ใช้บอกว่า "ดูแปลกมาก"
const REAL_STORY = `หมึกหกท่วมโต๊ะ... พู่กันพังหมด
สวี่เหลาด้ามสั้น... ลองจับจนพอดี

สัปดาห์ต่อมา... สั่งทำยี่สิบสี่ด้าม
ฝนตกนอกร้าน... ข้างในอบอุ่นคึกคัก
ด้ามสั้นไม่หรู... แต่ส่งใจถึงบ้าน`
const REAL_TAIL = `

ฟังคนซื้อเล่าก่อน... คุณจะเห็นความต้องการจริง
สัปดาห์นี้ลองถามลูกค้า... ว่าติดขัดตรงไหนก่อนขาย`

test('endsWithLesson: จับข้อคิด/คำแนะนำถึงคนดูท้ายบท ไม่จับเนื้อเรื่อง', () => {
  assert.equal(endsWithLesson(REAL_STORY + REAL_TAIL), true)
  assert.equal(endsWithLesson(REAL_STORY), false) // "ลองจับจนพอดี" กลางเรื่องไม่นับ
  for (const tail of ['วันนี้ลองถามลูกค้าว่า... เขาติดขัดเรื่องอะไร', 'ลองมองหาคนที่ยังไม่มีใครดูแล แล้วเริ่มทำสิ่งเล็กๆ ให้เขาวันนี้', 'แล้วรักษามาตรฐานเดิม... กับลูกค้าหนึ่งรายที่คุณหวงที่สุด', 'เรื่องนี้สอนเราว่า... ฟังก่อนขาย']) {
    assert.equal(endsWithLesson(`${REAL_STORY}\n${tail}`), true, tail)
  }
  assert.equal(endsWithLesson(`${REAL_STORY}\nเขารักษาคุณภาพไว้ได้ทุกด้าม`), false) // คุณภาพ ไม่ใช่ "คุณ"
  assert.equal(endsWithLesson(`${REAL_STORY}\nถ้าเป็นคุณ จะฟังลูกค้าก่อนไหม?`), false) // ชวนคุย (เปิดไว้) ไม่นับ
  // โหมดผู้เล่าเรื่องใช้ "คุณ" ได้ แต่ยังห้ามชวนไปลองทำ
  assert.equal(endsWithLesson(`${REAL_STORY}\nผมว่าคุณก็คงเห็นภาพแล้ว`, { self: true }), false)
  assert.equal(endsWithLesson(`${REAL_STORY}\nสัปดาห์นี้ลองถามลูกค้าดูครับ`, { self: true }), true)
  // บรรทัด "คำอ่าน:" ท้ายบทไม่ใช่ narration
  assert.equal(endsWithLesson(`${REAL_STORY}${REAL_TAIL}\n\nคำอ่าน:\nสวี่ = สฺวี่`), true)
  assert.equal(endsWithLesson(`${REAL_STORY}\n\nคำอ่าน:\nสวี่ = สฺวี่`), false)
})

test('stripLessonTail: ตัดบรรทัดข้อคิดท้ายบท เก็บเรื่อง คำอ่าน และชวนคุย', () => {
  assert.equal(stripLessonTail(REAL_STORY + REAL_TAIL), `${REAL_STORY}\n`)
  assert.equal(stripLessonTail(`${REAL_STORY}${REAL_TAIL}\n\nคำอ่าน:\nสวี่ = สฺวี่`), `${REAL_STORY}\n\nคำอ่าน:\nสวี่ = สฺวี่`)
  assert.equal(stripLessonTail(`${REAL_STORY}${REAL_TAIL}\nถ้าเป็นคุณ จะฟังก่อนไหม?`), `${REAL_STORY}\n\nถ้าเป็นคุณ จะฟังก่อนไหม?\n`)
  assert.equal(stripLessonTail(REAL_STORY), REAL_STORY)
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

test('Blueprint V7: กฎหมวด 1–3 ตรงกับชื่อหมวดใน prompts.js · กฎลิขสิทธิ์ตำรา · กฎการเงิน · STAGE 2 จบที่เรื่อง', () => {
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
  assert.match(stage2, /จบที่เรื่อง ไม่มีประโยคปิดท้าย/)
  assert.doesNotMatch(BLUEPRINT, /ข้อคิด 2–3 บรรทัด|ปิดด้วยข้อคิด|Takeaway/)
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

test('BUSINESS_ENDING: โหมดผู้เล่าเรื่องใช้ ผม/คุณ ระหว่างเล่าได้ แต่ตอนจบห้ามข้อคิด · ไม่อ้าง Blueprint เก่า', () => {
  assert.match(BUSINESS_ENDING, /โหมดผู้เล่าเรื่อง[^\n]*"ผม\/คุณ"[^\n]*ตอนจบก็ห้ามสรุปข้อคิด/)
  assert.doesNotMatch(BUSINESS_ENDING, /ข้อความเก่าใน Blueprint/)
  assert.doesNotMatch(promptOf(PROFILES.self, 'th'), /แล้วปิดด้วยข้อคิด|ลองดูว่าในร้านของคุณ/)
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

test('autopilot ขอเขียนใหม่เมื่อบทปิดด้วยข้อคิด · รอบสุดท้ายตัดข้อคิดทิ้ง', () => {
  const ap = read('pipeline/autopilot.mjs')
  assert.match(ap, /endsWithLesson\(text, \{ self: selfMode \}\)/)
  assert.match(ap, /text = stripLessonTail\(text, \{ self: selfMode \}\)/)
  assert.match(read('pipeline/lib/prompts.mjs'), /endsWithLesson, stripLessonTail/)
})

test('STORY_CRAFT/ปรับความยาว ไม่สั่งข้อคิดปิดท้ายแล้ว', () => {
  assert.doesNotMatch(STORY_CRAFT, /ข้อคิดปิดท้าย/)
  assert.doesNotMatch(reviseLengthPrompt('th', { minutes: 2, target: 1 }), /ข้อคิดปิดท้าย/)
  assert.doesNotMatch(reviseLengthPrompt('th', { minutes: 0.5, target: 1 }), /ข้อคิดปิดท้ายคงไว้/)
})

// ผู้ใช้ (10 ธ.ค. 2026) อ่านบทคลิปแรกบน 24hrs: "ไม่ค่อยเฉียบคม แถมย้อนแย้ง" — ขึ้นราคาสามเท่าแล้วทิ้ง · คำคมกลางเรื่อง · สำเร็จง่าย · ใช้ชื่อในตัวอย่าง
test('BUSINESS_ENDING: ตรวจตรรกะเรื่องก่อนส่ง 5 ข้อ', () => {
  assert.match(BUSINESS_ENDING, /ตรรกะของเรื่อง — ตรวจบทเองก่อนส่ง/)
  assert.match(BUSINESS_ENDING, /ห้ามโยนการกระทำแล้วทิ้ง/)
  assert.match(BUSINESS_ENDING, /เหตุและผลเป็นไปได้จริง/)
  assert.match(BUSINESS_ENDING, /บททดสอบอีกอย่างน้อยหนึ่งครั้ง/)
  assert.match(BUSINESS_ENDING, /ห้ามตัวละครพูดคำคมสรุปหลักคิด/)
  for (const p of Object.values(PROFILES)) for (const lang of ['th', 'en', 'zh']) assert.match(promptOf(p, lang), /ตรรกะของเรื่อง/)
})

test('ชื่อตัวละครคิดใหม่ทุกคลิป ไม่ใช้ชื่อในตัวอย่าง', () => {
  const p = promptOf(PROFILES.trade, 'th')
  assert.match(p, /ห้ามใช้ เถ้าแก่หลิว ป้าเหมย อาเฮง/)
  assert.match(BLUEPRINT, /คิดใหม่ทุกคลิป/)
})
