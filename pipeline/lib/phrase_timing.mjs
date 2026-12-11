/**
 * เวลาจริงของแต่ละวลีในประโยค — ให้ซับไตเติลเปลี่ยนจอตรงกับเสียงพากย์
 *
 * ผู้ใช้ (11 ธ.ค. 2026): "ซับไตเติลกับบทพากย์ไม่ตรงกันเลย ทำให้ดูแล้วงง"
 * บทนิทานธุรกิจมี "..." แทบทุกบรรทัด ("สวี่เริ่มร้านใหม่... เงินเหลือยี่สิบตำลึง") และ VoxCPM2 พากย์ทีละท่อนแล้วต่อด้วยความเงียบจริง
 * ซับแบบไล่สีเดิมเดาเวลาคำจากความยาวตัวอักษร → จอโชว์ "ใหม่ เงิน" ข้ามช่วงหยุด และสีวิ่งนำ/ตามเสียงเกือบครึ่งวินาที
 *
 * ที่นี่: อ่านไฟล์เสียงของแต่ละประโยค (02_audio/segments/NNNN.wav — ตรงกับ start..end ใน timeline พอดี)
 * หาช่วงเงียบด้วย ffmpeg silencedetect แล้วเลือกช่วงที่ยาวที่สุด (จำนวนเท่ากับจุด "...") เป็นรอยต่อของวลี
 * วัดจากคลิปจริง: ช่วงหยุดตรง "..." ยาว ~0.45 วิ (เงียบที่แทรก 0.28 + หัวท้ายท่อน) · ช่วงหยุดกลางวลีของ VoxCPM2 ถูกตัดเหลือไม่เกิน 0.35
 * หาไม่ครบ/ไม่มีไฟล์ = ไม่ใส่ phrases ให้ประโยคนั้น (ซับใช้เวลาประมาณแบบเดิม)
 */
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { run, eachLimit } from './ffmpeg.mjs'

/** จุดแบ่งวลีในบท — เหมือนที่ voxcpm.mjs ใช้แยกท่อนพากย์ */
export const PHRASE_BREAK = /\s*(?:\.{2,}|…)\s*/
export const phrasesOf = (text) => String(text ?? '').split(PHRASE_BREAK).map((p) => p.trim()).filter(Boolean)

const NOISE_DB = -35
const MIN_SILENCE = 0.12
const EDGE = 0.03 // ช่วงเงียบที่ชนหัว/ท้ายไฟล์ = เงียบหัวท้าย ไม่ใช่รอยต่อวลี

/** ข้อความ log ของ silencedetect → [{ start, end }] (ช่วงที่ยังเงียบอยู่ตอนไฟล์จบ = ถึงท้ายไฟล์) */
export function parseSilences(log, duration) {
  const out = []
  let open = null
  for (const m of String(log).matchAll(/silence_(start|end):\s*(-?[\d.]+)/g)) {
    const t = Math.max(0, Number(m[2]))
    if (m[1] === 'start') open = t
    else if (open != null) {
      out.push({ start: open, end: t })
      open = null
    }
  }
  if (open != null && duration) out.push({ start: open, end: duration })
  return out
}

/**
 * ช่วงเงียบในไฟล์ประโยค → เวลาเริ่ม/จบของแต่ละวลี (วินาทีนับจากหัวไฟล์) หรือ null ถ้าหารอยต่อได้ไม่ครบ
 * @param {{start:number,end:number}[]} silences
 */
export function splitByPauses(silences, duration, count) {
  if (!(duration > 0) || count < 1) return null
  const lead = silences.find((s) => s.start <= EDGE)
  const trail = silences.find((s) => s.end >= duration - EDGE)
  const speechStart = lead && lead !== trail ? lead.end : 0
  const speechEnd = trail && trail !== lead ? trail.start : duration
  if (!(speechEnd > speechStart)) return null
  const inner = silences.filter((s) => s !== lead && s !== trail && s.start > speechStart && s.end < speechEnd && s.end - s.start >= MIN_SILENCE)
  if (inner.length < count - 1) return null
  const cuts = [...inner].sort((a, b) => b.end - b.start - (a.end - a.start)).slice(0, count - 1).sort((a, b) => a.start - b.start)
  const spans = []
  for (let k = 0; k < count; k++) {
    spans.push({ start: k ? cuts[k - 1].end : speechStart, end: k < count - 1 ? cuts[k].start : speechEnd })
  }
  return spans
}

/** ช่วงเงียบ + ความยาวไฟล์ที่ ffmpeg อ่านได้ ("Duration: 00:00:02.99") */
async function silencesOf(file, duration) {
  const log = await run('ffmpeg', ['-hide_banner', '-nostats', '-i', file, '-af', `silencedetect=noise=${NOISE_DB}dB:d=${MIN_SILENCE}`, '-f', 'null', '-'])
  const d = /Duration:\s*(\d+):(\d+):([\d.]+)/.exec(log)
  const fileDuration = d ? Number(d[1]) * 3600 + Number(d[2]) * 60 + Number(d[3]) : null
  return { silences: parseSilences(log, duration), fileDuration }
}

/**
 * ใส่ entry.phrases = [{ text, start, end }] (เวลาในวิดีโอ) ให้ทุกประโยคที่มีไฟล์เสียงของตัวเอง
 * ประโยคเดียวไม่มี "..." ก็ได้ phrases 1 ชิ้น = ช่วงที่มีเสียงพูดจริง (ไม่นับเงียบหัวท้าย)
 * timeline จากการถอดเสียงไฟล์นำเข้า (source: 'asr') ไม่มีไฟล์รายประโยค → ไม่แตะ
 * @returns จำนวนประโยคที่ได้เวลาจริง
 */
export async function attachPhraseTimes(timeline, segmentsDir) {
  const entries = timeline?.entries ?? []
  if (timeline?.source === 'asr' || !existsSync(segmentsDir)) return 0
  let done = 0
  await eachLimit(entries, 6, async (e) => {
    const phrases = phrasesOf(e.text)
    const file = join(segmentsDir, `${String(e.index).padStart(4, '0')}.wav`)
    const duration = e.end - e.start
    if (!phrases.length || !existsSync(file) || !(duration > 0)) return
    const found = await silencesOf(file, duration).catch(() => null)
    // ไฟล์ไม่ตรงกับ timeline (ทำเสียงใหม่แต่ยังไม่ได้ทำ timecode) → ไม่ใช้ ดีกว่าเวลาผิด
    if (!found || (found.fileDuration != null && Math.abs(found.fileDuration - duration) > 0.1)) return
    const spans = splitByPauses(found.silences, duration, phrases.length)
    if (!spans) return
    e.phrases = phrases.map((text, k) => ({ text, start: e.start + spans[k].start, end: e.start + spans[k].end }))
    done++
  })
  return done
}
