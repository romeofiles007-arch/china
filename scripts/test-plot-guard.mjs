// เทสต์: โครงเรื่อง (Plot) — ผู้ใช้ (11 ธ.ค. 2026) "ออกมาเรื่องซ้ำ และเรื่องนี้ไม่น่าสนใจเลย ทำไมยังเกิดปัญหาเดิมอีก"
//   node scripts/test-plot-guard.mjs
// 4 คลิปติดกัน (หมั่นโถว · พ่อค้าป๋าย · น้ำเต้าหู้ · ช่างทอง) ชื่อและหลักธุรกิจต่างกัน ตัวกันซ้ำจึงปล่อยผ่าน
// แต่บทเป็นโครงเดียวกันหมด: คู่แข่งตัดราคา → ทุกคนให้ลดตาม → ตัวเอกไม่ลดแล้วชนะ
// เพราะโครงเรื่องถูกคิดตอนเขียนบท ไม่มีใครตรวจ + ตัวอย่างใน prompt ("แพงกว่าสามเท่าแต่คนต่อคิว") ถูกลอกไปเป็นหัวข้อตรงๆ
import assert from 'node:assert/strict'
import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { scoredTopicsPrompt, parseScoredTopics, scriptPrompt, scriptPlotRule, ANGLES, CATEGORIES, STORY_TITLE_RULE } from '../extension/prompts.js'
import { dedupePrompt, screenTopics } from '../extension/dedupe.js'
import { recentTopics } from '../pipeline/lib/topic-guard.mjs'
import { panelPick } from '../pipeline/lib/topics.mjs'

let passed = 0
const test = async (name, fn) => { await fn(); passed++; console.log(`  ✓ ${name}`) }

await test('prompt หัวข้อขอคอลัมน์ Plot พร้อมกฎเดิมพันหนัก และส่งโครงเรื่องที่ทำไปแล้วให้เลี่ยง', () => {
  const p = scoredTopicsPrompt('BP', { genre: 'mix', recentPlots: ['คู่แข่งตัดราคา → ไม่ลดตาม → ชนะด้วยลูกค้าเก่า'] })
  assert.match(p, /\| # \| Video Title \| Genre \| Theme \| Plot \| Hook \|/)
  assert.match(p, /เดิมพันต้องหนักจริง/)
  assert.match(p, /ห้ามใช้โครง "คู่แข่งตัดราคา/)
  assert.ok(p.includes('· คู่แข่งตัดราคา → ไม่ลดตาม → ชนะด้วยลูกค้าเก่า'))
  assert.doesNotMatch(scoredTopicsPrompt('BP', {}), /โครงเรื่องของคลิปที่ทำไปแล้ว/)
})

await test('ตัวอย่างที่ถูกลอกเป็นหัวข้อ (แพงกว่า…เท่า · คู่แข่งใหญ่กว่า…เท่า) ไม่อยู่ใน prompt แล้ว', () => {
  const all = [ANGLES.join('\n'), STORY_TITLE_RULE, CATEGORIES.map((c) => c.topics).join('\n'), scoredTopicsPrompt('BP', {})].join('\n')
  assert.doesNotMatch(all, /แพงกว่า|สามเท่า|ใหญ่กว่า ___ เท่า/)
})

await test('อ่านคอลัมน์ Plot ได้ · ตารางรุ่นเก่าไม่มี Plot ก็ยังอ่านคะแนนถูก', () => {
  const rows = parseScoredTopics(`| # | Video Title | Genre | Theme | Plot | Hook | Search | Visual | Score | Why |
|---|---|---|---|---|---|---|---|---|---|
| 1 | ช่างย้อมผ้ากับผ้าพันพับ | หมวด 1 · ค้าขายและการตลาด | ของล้นสต็อกขายไม่ออก / ขายประโยชน์ ไม่ใช่ขายของ | สีเพี้ยนทั้งล็อต → ขายเป็นลายใหม่ → ได้ออเดอร์วัง | 8 | 7 | 9 | 84 | ภาพสวย |
| 2 | เก่า | หมวด 1 · ค้าขายและการตลาด | ของล้นสต็อกขายไม่ออก / ขายประโยชน์ ไม่ใช่ขายของ | 7 | 7 | 7 | 70 | ดี |`)
  assert.equal(rows[0].plot, 'สีเพี้ยนทั้งล็อต → ขายเป็นลายใหม่ → ได้ออเดอร์วัง')
  assert.deepEqual([rows[0].hook, rows[0].score, rows[0].why], [8, 84, 'ภาพสวย'])
  assert.equal('plot' in rows[1], false)
  assert.deepEqual([rows[1].hook, rows[1].score, rows[1].why], [7, 70, 'ดี'])
})

await test('ตัวกันซ้ำเห็นโครงเรื่อง และนับโครงเดียวกันเป็นซ้ำแม้ป้ายหลักธุรกิจต่างกัน', async () => {
  const recent = [{ title: 'หมั่นโถวสามเท่า', key: 'ตั้งราคาสูง', plot: 'คู่แข่งตัดราคา → ไม่ลด → ชนะด้วยลูกค้าเก่า' }]
  const cands = [{ title: 'ช่างทองไม่ถอย', plot: 'คู่แข่งใหญ่ลดราคา → ไม่ลด → ชนะด้วยกล่องเก็บของ' }]
  const p = dedupePrompt(cands, recent)
  assert.ok(p.includes('〔โครงเรื่อง: คู่แข่งตัดราคา → ไม่ลด → ชนะด้วยลูกค้าเก่า〕'))
  assert.ok(p.includes('〔โครงเรื่อง: คู่แข่งใหญ่ลดราคา → ไม่ลด → ชนะด้วยกล่องเก็บของ〕'))
  assert.match(p, /โครงเรื่องเดียวกัน แม้ชื่อหลักธุรกิจที่ติดไว้ต่างกัน/)
  // ช่องโหว่เดิม: "สถานการณ์เดียวกันแต่คนละหลักธุรกิจ = คนละเรื่อง"
  assert.doesNotMatch(p, /สถานการณ์เดียวกันแต่คนละหลักธุรกิจ/)
  // ข้อที่ผ่านยังพกโครงเรื่องไปกับหัวข้อ
  const out = await screenTopics([{ title: 'ใหม่', plot: 'โครง X' }], recent, async () => '[{"n":1,"dup":false,"same":null,"key":"k","why":""}]')
  assert.equal(out.fresh[0].plot, 'โครง X')
})

await test('โครงเรื่องเก็บไว้กับคลิป (panelPick) และ recentTopics อ่านกลับมาได้', () => {
  assert.equal(panelPick({ title: 't', plot: '  โครง A  ' }, 'mix').chosen.plot, 'โครง A')
  assert.equal('plot' in panelPick({ title: 't' }, 'mix').chosen, false)
  const root = mkdtempSync(join(tmpdir(), 'plot-'))
  mkdirSync(join(root, 'a', '01_script'), { recursive: true })
  writeFileSync(join(root, 'a', '01_script', 'topics_scored.json'), JSON.stringify({ chosen: { title: 'เรื่อง A', key: 'k', plot: 'โครง A' } }))
  assert.equal(recentTopics(5, root)[0].plot, 'โครง A')
})

await test('บทถูกสั่งให้เขียนตามโครงที่กำหนด และเลี่ยงโครงของคลิปล่าสุด', () => {
  const p = scriptPrompt('BP', 'ช่างย้อมผ้า', { language: 'th', targetMinutes: 1, plot: 'โครง A', avoidPlots: ['โครง B', 'โครง A'] })
  assert.match(p, /โครงเรื่องของคลิปนี้ .*:\*\* โครง A/)
  assert.match(p, /- โครง B/)
  assert.doesNotMatch(p, /- โครง A/)
  assert.equal(scriptPlotRule(null, []), '')
  // สไตล์บทไม่ดันโครง "ทุกคนบอกให้ทำอีกทาง" แล้ว
  assert.doesNotMatch(p, /เทียบทางที่คนอื่นแนะนำ|ขึ้นราคาทั้งที่ร้านเงียบ/)
  assert.match(p, /ห้ามใช้โครง "คู่แข่งตัดราคา/)
})

console.log(`\n${passed} ผ่าน`)
