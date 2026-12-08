// บทต้องเข้มข้น และปิดด้วยข้อคิดสั้นคม 2–3 บรรทัดที่ผูกกับเรื่อง
//   node --test scripts/test-story-ending.mjs
// ผู้ใช้ (8 ธ.ค. 2026): "เรื่องจีนไม่น่าสนใจ ดูเบามาก ข้อคิดก็ไม่มี ไร้ประโยชน์ ไม่เข้มข้น ปรับใหม่"
// (แทนกฎ 20 พ.ย. 2026 ที่ให้เล่าอย่างเดียวแล้วปิดด้วยประโยคเฉียบคมประโยคเดียว)
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { scriptPrompt, scoredTopicsPrompt, pickThemes, STORY_ENDING, moodRule } from '../extension/prompts.js'

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8')
const BLUEPRINT = read('extension/VDO Concept.txt')
// คำสั่งเดิมที่ห้ามข้อคิด — ห้ามเหลือในคำสั่งเขียนบท ไม่งั้น ChatGPT ได้คำสั่งขัดกันเอง
const NO_LESSON_ASKS = [/เล่าเรื่องอย่างเดียว/, /ห้ามถอดข้อคิด/, /ไม่ถอดข้อคิด/, /ไม่ถอดบทเรียน/, /ไม่สรุปบทเรียน/, /ประโยคเฉียบคมสั้นๆ (เพียง )?1 ประโยค/, /เรื่องเล่าล้วน/]

const PROFILES = {
  novel: { category: 'sanguo', narration: 'novel' },
  history: { category: 'sanguo', narration: 'history' },
  sage: { category: 'sage' },
  tale: { category: 'tale' },
  self: { category: 'self', self: { name: 'ทดสอบ' } },
}

for (const [name, profile] of Object.entries(PROFILES)) {
  test(`คำสั่งเขียนบท (${name}): มีกฎตอนจบแบบมีข้อคิด และไม่มีคำสั่งห้ามข้อคิดหลงเหลือ`, () => {
    const prompt = scriptPrompt(BLUEPRINT, 'เปาบุ้นจิ้นกับคดีแมวสลับองค์ชาย', {
      language: 'th', targetMinutes: 1, profile: { ...profile, mood: 'happy' }, theme: { area: 'การงานและเพื่อนร่วมงาน', dhamma: 'ความเที่ยงตรงที่ไม่เกรงอำนาจ' }, engage: false,
    })
    assert.ok(prompt.includes(STORY_ENDING), 'ต้องมีกฎตอนจบ')
    const rest = prompt.split(STORY_ENDING).join("")
    for (const re of NO_LESSON_ASKS) assert.ok(!re.test(rest), `ยังมีคำสั่งห้ามข้อคิด ${re}`)
    assert.match(prompt, /หลักคิดแกนของคลิปนี้: ความเที่ยงตรงที่ไม่เกรงอำนาจ/)
    assert.doesNotMatch(prompt, /ด้านชีวิตของคลิปนี้/, 'ด้านชีวิตคนยุคนี้ดึงเรื่องให้กลายเป็นช่วงเวลาเล็กๆ — ไม่ใช้แล้ว')
  })
}

test('กฎตอนจบ: ข้อคิด 2–3 บรรทัด ผูกกับเรื่อง ไม่เทศนา', () => {
  assert.match(STORY_ENDING, /ต้องมีข้อคิด/)
  assert.match(STORY_ENDING, /ข้อคิด 2–3 บรรทัด/)
  assert.match(STORY_ENDING, /อ้างสิ่งที่เกิดในเรื่องนี้/)
  assert.match(STORY_ENDING, /ห้ามเทศนายาว/)
})

test('คำสั่งคิดหัวข้อ: บังคับเดิมพันหนัก ห้ามหัวข้อเบา และไม่ผูกด้านชีวิตคนยุคนี้', () => {
  for (const narration of ['novel', 'history']) {
    const prompt = scoredTopicsPrompt(BLUEPRINT, { genre: 'mix', narration, themes: pickThemes(5) })
    assert.match(prompt, /ความเข้มข้น \(สำคัญมาก ทุกข้อ\)/)
    assert.match(prompt, /ห้ามหัวข้อเบา/)
    assert.doesNotMatch(prompt, /ด้านชีวิต: /)
  }
})

test('แนวเพิ่มความสุข: ยังต้องมีเดิมพันหนัก ไม่ใช่ความสุขเล็กๆ', () => {
  const rule = moodRule('happy', 'topics')
  assert.match(rule, /เดิมพันยังต้องหนัก/)
  assert.doesNotMatch(rule, /เช่น ความสุขเล็กๆ/)
})

test('autopilot ไม่ตีกลับบทที่ปิดด้วยข้อคิดแล้ว', () => {
  const src = read('pipeline/autopilot.mjs')
  assert.doesNotMatch(src, /endsWithLesson\(text\)/)
})
