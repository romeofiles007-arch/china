// ซับไตเติลตรงกับเสียงพากย์ — ผู้ใช้ (11 ธ.ค. 2026): "ซับไตเติลกับบทพากย์ไม่ตรงกันเลย ทำให้ดูแล้วงง"
//   node --test scripts/test-subtitle-sync.mjs
// คลิปจริงบน 24hrs: จอโชว์ "ใหม่ เงิน" (ท้ายวลีหนึ่ง + หัววลีถัดไป ข้ามช่วงหยุดตรง "...") และสีไล่นำ/ตามเสียงเพราะเดาเวลาจากความยาวตัวอักษร
import test from 'node:test'
import assert from 'node:assert/strict'
import { parseSilences, splitByPauses, phrasesOf } from '../pipeline/lib/phrase_timing.mjs'
import { buildAss } from '../pipeline/lib/subtitles.mjs'

// log จริงของ ffmpeg silencedetect บนไฟล์ 0001.wav ของคลิป "วันที่ลูกค้าคนแรก…" (ยาว 3.18 วิ)
const LOG_0001 = '[silencedetect @ 0x1] silence_start: 1.221271\n[silencedetect @ 0x1] silence_end: 1.661125 | silence_duration: 0.439854\n'
// ไฟล์ 0000.wav (2.99 วิ): เงียบหัวไฟล์ 0.43 + ช่วงหยุดสั้นกลางวลีแรก 2 ช่วง + ช่วงหยุดตรง "..." ยาวสุด
const LOG_0000 = 'silence_start: 0\nsilence_end: 0.429396\nsilence_start: 0.579125\nsilence_end: 0.729271\nsilence_start: 0.911312\nsilence_end: 1.152312\nsilence_start: 1.66425\nsilence_end: 2.131104\n'

test('phrasesOf แยกวลีตรง "..." / "…" เหมือนที่ VoxCPM2 แยกท่อนพากย์', () => {
  assert.deepEqual(phrasesOf('สวี่เริ่มร้านใหม่... เงินเหลือยี่สิบตำลึง'), ['สวี่เริ่มร้านใหม่', 'เงินเหลือยี่สิบตำลึง'])
  assert.deepEqual(phrasesOf('วันแรก...คนผ่านไปมา… ไม่แวะ'), ['วันแรก', 'คนผ่านไปมา', 'ไม่แวะ'])
  assert.deepEqual(phrasesOf('ราคา 3.5 ตำลึง'), ['ราคา 3.5 ตำลึง'])
  assert.deepEqual(phrasesOf('จบแล้ว...'), ['จบแล้ว'])
})

test('splitByPauses: ใช้ช่วงเงียบที่ยาวที่สุดเป็นรอยต่อวลี ไม่ใช่ช่วงหยุดสั้นกลางวลี · ตัดเงียบหัวไฟล์', () => {
  const a = splitByPauses(parseSilences(LOG_0001, 3.18), 3.18, 2)
  assert.deepEqual(a.map((s) => [+s.start.toFixed(2), +s.end.toFixed(2)]), [[0, 1.22], [1.66, 3.18]])
  const b = splitByPauses(parseSilences(LOG_0000, 2.99), 2.99, 2)
  assert.deepEqual(b.map((s) => [+s.start.toFixed(2), +s.end.toFixed(2)]), [[0.43, 1.66], [2.13, 2.99]])
  // วลีเดียว = ช่วงที่มีเสียงจริง
  assert.deepEqual(splitByPauses(parseSilences(LOG_0000, 2.99), 2.99, 1).map((s) => +s.start.toFixed(2)), [0.43])
  // หารอยต่อไม่ครบ → null (ซับใช้เวลาประมาณแบบเดิม)
  assert.equal(splitByPauses(parseSilences(LOG_0001, 3.18), 3.18, 3), null)
  assert.equal(splitByPauses([], 0, 1), null)
})

test('parseSilences: เงียบค้างจนจบไฟล์นับถึงท้ายไฟล์', () => {
  assert.deepEqual(parseSilences('silence_start: 2.5\n', 3), [{ start: 2.5, end: 3 }])
})

const dialogues = (ass) => ass.split('\n').filter((l) => l.startsWith('Dialogue: 0,')).map((l) => {
  const [, start, end] = l.split(',')
  const text = l.slice(l.lastIndexOf('}') + 1)
  return { start, end, text: l.replace(/^.*?,,0,0,0,,\{[^}]*\}/, '').replace(/\{[^}]*\}/g, ''), raw: l, last: text }
})

const ENTRY = { index: 1, text: 'สวี่เริ่มร้านใหม่... เงินเหลือยี่สิบตำลึง', start: 3.49, end: 6.67 }

test('ซับไล่สี: 1 จอ = 1 วลีที่พูด ไม่ข้ามช่วงหยุด ("ใหม่ เงิน" ต้องไม่เกิด)', () => {
  const ass = buildAss([{ ...ENTRY }], { width: 1080, height: 1920, style: 'fill-red' })
  const ds = dialogues(ass)
  assert.deepEqual(ds.map((d) => d.text), ['สวี่เริ่มร้านใหม่', 'เงินเหลือยี่สิบตำลึง'])
})

test('ซับไล่สี: มีเวลาจริงของวลี → เปลี่ยนจอตรงช่วงหยุดในเสียง และหน่วงการไล่สีจนเริ่มพูด', () => {
  const e = { ...ENTRY, phrases: [{ text: 'สวี่เริ่มร้านใหม่', start: 3.49, end: 4.71 }, { text: 'เงินเหลือยี่สิบตำลึง', start: 5.15, end: 6.67 }] }
  const [a, b] = dialogues(buildAss([e], { width: 1080, height: 1920, style: 'fill-red' }))
  assert.equal(a.start, '0:00:03.49')
  assert.equal(a.end, '0:00:05.15') // ค้างจนวลีถัดไปเริ่มพูดจริง
  assert.equal(b.start, '0:00:05.15')
  // ไล่สีวลีแรกเสร็จตอนเสียงวลีแรกจบ (4.71) ไม่ลากผ่านช่วงหยุด
  const sum = (raw) => [...raw.matchAll(/\\kf(\d+)/g)].reduce((n, m) => n + Number(m[1]), 0)
  assert.ok(Math.abs(sum(a.raw) - 122) <= 2, `วลีแรกไล่สี ${sum(a.raw)}/100 วิ`)
  // ประโยคแรกของคลิปมีเงียบหัวไฟล์ → ขึ้นจอได้ แต่ยังไม่ไล่สีจนถึงคำแรก
  const lead = { index: 0, text: 'หมึกหกท่วมโต๊ะ... พู่กันพังหมด', start: 0, end: 2.99, phrases: [{ text: 'หมึกหกท่วมโต๊ะ', start: 0.43, end: 1.66 }, { text: 'พู่กันพังหมด', start: 2.13, end: 2.99 }] }
  const [first] = dialogues(buildAss([lead], { width: 1080, height: 1920, style: 'fill-red' }))
  assert.equal(first.start, '0:00:00.05')
  assert.match(first.raw, /\{\\k38\}\{\\kf/)
})

test('ซับไล่สี: phrases ไม่ครบ/ไม่มี → ยังแบ่งจอตามวลี เวลาประมาณแบบเดิม', () => {
  const e = { ...ENTRY, phrases: [{ text: 'x', start: 3.5, end: 6.6 }] }
  const ds = dialogues(buildAss([e], { width: 1080, height: 1920, style: 'fill-red' }))
  assert.deepEqual(ds.map((d) => d.text), ['สวี่เริ่มร้านใหม่', 'เงินเหลือยี่สิบตำลึง'])
  assert.equal(ds[0].start, '0:00:03.49')
})

test('ซับไล่สี: วลียาวเกินจอแบ่งเป็นท่อนในวลีเดียวกัน · บทเก่าไม่มี "..." ยังแบ่งตามช่องว่าง', () => {
  const long = dialogues(buildAss([{ index: 0, text: 'ฟังคนซื้อเล่าก่อน... คุณจะเห็นความต้องการจริงทุกครั้งที่เปิดร้าน', start: 0, end: 5 }], { width: 1080, height: 1920, style: 'fill-red' }))
  assert.equal(long[0].text, 'ฟังคนซื้อเล่าก่อน')
  assert.ok(long.length >= 3)
  assert.equal(long.slice(1).map((d) => d.text).join(''), 'คุณจะเห็นความต้องการจริงทุกครั้งที่เปิดร้าน')
  const old = dialogues(buildAss([{ index: 0, text: 'หนึ่งเดือนผ่านไป คนงานต่อคิวสิบห้าคนทุกเช้า', start: 0, end: 4 }], { width: 1080, height: 1920, style: 'fill-red' }))
  assert.equal(old[0].text, 'หนึ่งเดือนผ่านไป')
})

test('ซับ Active: ใช้เวลาจริงของวลีด้วย — คำแรกของวลีที่สองไฮไลต์ตอนเสียงวลีที่สองเริ่ม', () => {
  const e = { ...ENTRY, phrases: [{ text: 'สวี่เริ่มร้านใหม่', start: 3.49, end: 4.71 }, { text: 'เงินเหลือยี่สิบตำลึง', start: 5.15, end: 6.67 }] }
  const ass = buildAss([e], { width: 1080, height: 1920, style: 'active-red' })
  const hi = ass.split('\n').find((l) => /\\1c&H[0-9A-F]+\}เงิน/.test(l))
  assert.ok(hi, 'ต้องมี event ที่ไฮไลต์ "เงิน"')
  assert.equal(hi.split(',')[1], '0:00:05.15')
})
