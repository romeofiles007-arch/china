/**
 * ตัวกันทำเรื่องซ้ำ — ส่วนที่คิดล้วนๆ ไม่แตะไฟล์ ไม่แตะเครือข่าย
 * ใช้ร่วมกันทั้ง 2 ทาง: แผงข้าง (ปุ่ม "เสนอหัวข้อ") และ pipeline (ผลิตต่อเนื่อง / autopilot)
 * ฝั่งอ่านไฟล์ว่าทำเรื่องอะไรไปแล้ว อยู่ที่ pipeline/lib/topic-guard.mjs (recentTopics)
 *
 * ทำไมต้องมี: ขอหัวข้อทุกครั้ง ChatGPT เปิดแชตใหม่ จำไม่ได้ว่าช่องนี้เคยทำเรื่องอะไร
 * ฝากไว้ใน prompt ว่า "ห้ามซ้ำ" อย่างเดียวไม่พอ — เรื่องเดียวกันที่ตั้งชื่อใหม่หลุดมาได้เรื่อยๆ
 * เช่น "พ่อค้าชากู้ชื่อเสียงร้านด้วยการแจกชาฟรีได้อย่างไร" กับ "กลยุทธ์ถ้วยชาแรกที่ไม่คิดเงิน" คือคลิปเดียวกัน
 * จึงให้โค้ดเป็นคนบังคับ ตรวจ 2 ชั้น:
 *   1) ในเครื่อง — ชื่อเหมือน/เกือบเหมือน หรือแก่นเรื่อง (key) เดียวกันกับที่ทำไปแล้ว → ตัดทิ้งทันที
 *   2) ChatGPT ตัดสิน "เนื้อเรื่อง" — เทียบหัวข้อที่เสนอกับเรื่องที่ทำไปแล้ว N เรื่องล่าสุดทีละข้อ
 *      ซ้ำ = พล็อตเดียวกันที่แค่เปลี่ยนสินค้า/ชื่อ/อาชีพ ตัวเอกคนเดียวกันในเหตุการณ์เดียวกัน
 *      ปมหรือจุดพลิกหลักเดียวกัน หรือสถานการณ์ + หลักธุรกิจแกนเดียวกัน แม้ตั้งชื่อต่างกัน
 * ทุกหัวข้อที่ผ่านได้ key (แก่นเรื่องสั้นๆ) เก็บไว้กับคลิป ให้รอบถัดไปเทียบได้แม่นขึ้น
 *
 * ChatGPT ตรวจไม่สำเร็จ (ตอบอ่านไม่ออก 2 รอบ) → ใช้ผลชั้นที่ 1 อย่างเดียวและเตือนไว้
 * ไม่หยุดการผลิตเพราะตัวตรวจล่ม
 */

/** เทียบกับกี่เรื่องล่าสุด */
export const GUARD_WINDOW = 100

// ── ชั้นที่ 1: ตรวจในเครื่อง ──────────────────────────────────────

/** ตัดช่องว่างและวรรคตอนออก — ใช้เทียบเท่านั้น (สะกดต่างกันเล็กน้อย เช่น จูล่ง / เตียวจูล่ง ให้ similarity จับ) */
export const squash = (s) => String(s ?? '').toLowerCase().normalize('NFC').replace(/[\s"'“”‘’!?？.,:;()\[\]{}…·—–\-\/]/g, '')

function grams(text, n = 3) {
  const t = squash(text)
  const set = new Set()
  for (let i = 0; i + n <= t.length; i++) set.add(t.slice(i, i + n))
  return set
}

/** สัดส่วนชิ้นตัวอักษร 3 ตัวที่ร่วมกัน (Jaccard) — 1 = เหมือนกันทุกตัว */
export function similarity(a, b) {
  const x = grams(a), y = grams(b)
  if (!x.size || !y.size) return squash(a) === squash(b) && !!squash(a) ? 1 : 0
  let both = 0
  for (const g of x) if (y.has(g)) both++
  return both / (x.size + y.size - both)
}

/** ชื่อเดียวกันหรือเกือบเหมือน (แก้คำไม่กี่คำ) — เกณฑ์ 0.7: ชื่อคนละเรื่องจริงในคลังคล้ายกันสูงสุดราว 0.4 */
export const NEAR_SAME = 0.7
export const nearSame = (a, b) => !!squash(a) && (squash(a) === squash(b) || similarity(a, b) >= NEAR_SAME)

/** เรื่องที่ทำไปแล้วซึ่งซ้ำกับหัวข้อนี้แบบเห็นได้จากตัวหนังสือ (ชื่อ หรือแก่นเรื่อง) — ไม่มี = null */
export function localDuplicate(topic, recent) {
  const title = typeof topic === 'string' ? topic : topic?.title
  const key = typeof topic === 'string' ? null : topic?.key
  for (const r of recent) {
    if (nearSame(title, r.title)) return r
    if (key && r.key && nearSame(key, r.key)) return r
  }
  return null
}

// ── ชั้นที่ 2: ChatGPT ตัดสินเนื้อเรื่อง ───────────────────────────

/**
 * prompt ตรวจเรื่องซ้ำ — candidates = [{ title, plot? }] · recent = ผลของ recentTopics()
 * plot = โครงเรื่องจากขั้นหัวข้อ (11 ธ.ค. 2026) — เดิมเทียบแค่ชื่อ+แก่นเรื่อง หลักธุรกิจคนละป้ายจึงผ่านทั้งที่บทเป็นโครงเดียวกัน
 */
export function dedupePrompt(candidates, recent) {
  const done = recent.map((r, i) => `${i + 1}. ${r.title}${r.key ? ` 〔แก่นเรื่อง: ${r.key}〕` : ''}${r.plot ? ` 〔โครงเรื่อง: ${r.plot}〕` : ''}`).join('\n')
  const fresh = candidates.map((c, i) => `${i + 1}. ${c.title}${c.plot ? ` 〔โครงเรื่อง: ${c.plot}〕` : ''}`).join('\n')
  return `คุณคือบรรณาธิการช่องนิทานธุรกิจจีนโบราณ (นิทานพ่อค้าและร้านค้าจีนโบราณที่แต่งขึ้น คลิปละหนึ่งหลักธุรกิจ)
งานนี้มีอย่างเดียวคือ "ตรวจเรื่องซ้ำ" ก่อนผลิตคลิป — ไม่ต้องให้คะแนน ไม่ต้องแก้ชื่อ

รายการ A — เรื่องที่ทำคลิปไปแล้ว ${recent.length} เรื่องล่าสุด:
${done || '(ยังไม่มี)'}

รายการ B — หัวข้อใหม่ที่เสนอ:
${fresh}

═══════════════════════════════════════
ตัดสินทีละข้อของรายการ B ว่า "ซ้ำ" กับข้อใดในรายการ A หรือไม่ — ถือว่าซ้ำเมื่อเข้าข้อใดข้อหนึ่ง:
- หลักธุรกิจเดียวกันในสถานการณ์เดียวกัน แม้ตั้งชื่อเรื่องต่างกัน
  (เช่น "ร้านชาที่ให้ชิมฟรีจนลูกค้าติดใจ" = "ถ้วยชาแถมที่ทำให้ลูกค้าประจำเต็มร้าน" ถ้าเป็นหลักเดียวกันและสถานการณ์เดียวกัน)
- พล็อตเดียวกันที่แค่เปลี่ยนสินค้า ชื่อตัวละคร หรืออาชีพ
  (เช่น พ่อค้าผ้ายอมขายขาดทุนวันแรกเพื่อได้ลูกค้าประจำ กับ พ่อค้าเกลือที่ทำแบบเดียวกันด้วยโครงเรื่องเดียวกัน)
- ตัวเอกคนเดียวกัน (ชื่อและอาชีพเดียวกัน) ในเหตุการณ์และบทเรียนเดียวกัน
- ใช้ปมหรือจุดพลิกหลักเดียวกันเป็นแกนของคลิป (เช่น ของที่ขายไม่ออกกลับกลายเป็นของที่ขายดีที่สุดเพราะเปลี่ยนวิธีขายเหมือนกัน)
- โครงเรื่องเดียวกัน แม้ชื่อหลักธุรกิจที่ติดไว้ต่างกัน — ดูที่โครงเรื่อง (ปม → การตัดสินใจของตัวเอก → จุดพลิก) ไม่ใช่ป้ายชื่อหลัก
  (เช่น "คู่แข่งตัดราคา ทุกคนให้ลดตาม ตัวเอกไม่ลดแล้วชนะด้วยลูกค้าเก่า" = "…ไม่ลดแล้วชนะด้วยของแถม" = "…ไม่ลดแล้วชนะเพราะมีเงินสำรอง" — คนดูรู้สึกว่าเรื่องเดิม)
- สถานการณ์ชีวิตเดียวกัน และสอนข้อคิดแกนเดียวกัน จนคนดูจะรู้สึกว่า "เคยดูคลิปนี้แล้ว"

ไม่ถือว่าซ้ำ:
- แค่ใช้รูปประโยคตั้งชื่อเหมือนกัน (เช่น "ทำไม…" "สิ่งที่…สอนคุณ" "เรื่องที่ไม่ค่อยมีใครเล่าของ…")
- หลักธุรกิจเดียวกันแต่คนละสถานการณ์ (เช่น หลักรักษาลูกค้าเก่า ในร้านน้ำชากับในอู่เรือ = คนละเรื่อง)
- สถานการณ์เดียวกันแต่ปม การตัดสินใจของตัวเอก และจุดพลิกต่างกันชัดเจน (เช่น ร้านที่สต็อกล้น เล่าเรื่องตัวเอกเอาของไปแลกเป็นวัตถุดิบ กับเล่าเรื่องตัวเอกยอมปิดร้านไปเปิดตลาดเมืองอื่น = คนละเรื่อง)
- ตัวเอกคนละคน เหตุการณ์ต่างกันชัดเจน แม้หลักธุรกิจใกล้เคียงกัน

ตัดสินเข้มไว้ก่อน: ถ้าลังเลว่าคนดูจะรู้สึกว่าซ้ำไหม ให้ถือว่าซ้ำ

ตอบเป็น JSON array ก้อนเดียวเท่านั้น ไม่มีคำนำหรือคำอธิบาย มีครบทุกข้อของรายการ B เรียงตามลำดับ รูปแบบนี้เป๊ะๆ:
[{"n": 1, "dup": false, "same": null, "key": "แก่นเรื่องสั้นๆ", "why": ""}, {"n": 2, "dup": true, "same": 17, "key": "แก่นเรื่องสั้นๆ", "why": "เหตุผล 1 ประโยค"}]
- n = เลขข้อในรายการ B
- dup = true เมื่อซ้ำ · same = เลขข้อในรายการ A ที่ซ้ำด้วย (ไม่ซ้ำ = null)
- key = แก่นเรื่องของข้อนั้น ไม่เกิน 12 คำ ภาษาไทย: หลักธุรกิจ + สถานการณ์ + ตัวเอก/สินค้าหลัก
  (เช่น "ให้ลูกค้าลองก่อนซื้อ · ร้านน้ำชาตลาดเช้า · เถ้าแก่เหมย", "กันเงินเก็บก่อนจ่ายอย่างอื่น · พ่อค้าเกลือ · อาเฮง")
- why = เหตุผลสั้นๆ เมื่อซ้ำ (ไม่ซ้ำ = "")`
}

/**
 * อ่านผลตรวจ — คืน [{ title, dup, sameAs, key, why }] เรียงตาม candidates · อ่านไม่ออก/ไม่ครบทุกข้อ = throw
 * dup แต่ระบุเลขข้อผิด → ยังนับว่าซ้ำ (sameAs = null) เพราะตัดสินเข้มไว้ก่อน
 */
export function parseDedupe(text, candidates, recent) {
  const raw = String(text ?? '')
  const start = raw.indexOf('[')
  const end = raw.lastIndexOf(']')
  if (start === -1 || end <= start) throw new Error('อ่านผลตรวจเรื่องซ้ำจากคำตอบของ ChatGPT ไม่ออก')
  let rows
  try {
    rows = JSON.parse(raw.slice(start, end + 1).replace(/\r?\n/g, ' '))
  } catch {
    throw new Error('ผลตรวจเรื่องซ้ำจาก ChatGPT ไม่ใช่ JSON ที่ถูกต้อง')
  }
  if (!Array.isArray(rows)) throw new Error('ผลตรวจเรื่องซ้ำจาก ChatGPT ไม่ใช่รายการ')
  const byN = new Map(rows.filter((r) => r && typeof r === 'object').map((r) => [Number(r.n), r]))
  return candidates.map((c, i) => {
    const r = byN.get(i + 1)
    if (!r) throw new Error(`ผลตรวจเรื่องซ้ำไม่มีข้อ ${i + 1}`)
    const dup = r.dup === true || r.dup === 'true'
    const same = Number(r.same)
    return {
      title: c.title,
      dup,
      sameAs: dup && Number.isInteger(same) && same >= 1 && same <= recent.length ? recent[same - 1] : null,
      key: String(r.key ?? '').trim().slice(0, 120) || null,
      why: String(r.why ?? '').trim().slice(0, 200),
    }
  })
}

/**
 * คัดหัวข้อที่เสนอ: ตัดเรื่องที่ซ้ำกับ recent ออก
 *   ask(prompt) → ข้อความตอบของ ChatGPT (แผงข้างถามเองในแท็บ · autopilot ส่งงานเข้า bridge) · ไม่ส่ง ask = ตรวจในเครื่องอย่างเดียว
 * คืน { fresh: หัวข้อที่ผ่าน (ลำดับเดิม + key), rejected: [{ title, sameAs, why, by: 'local' | 'ai' }], judged: ChatGPT ตรวจสำเร็จไหม, error }
 */
export async function screenTopics(candidates, recent, ask, { tries = 2 } = {}) {
  const rejected = []
  let pool = []
  for (const c of candidates) {
    const hit = localDuplicate(c, recent)
    if (hit) rejected.push({ title: c.title, sameAs: hit, why: 'ชื่อเรื่องเหมือนหรือเกือบเหมือนเรื่องที่ทำไปแล้ว', by: 'local' })
    else pool.push(c)
  }
  if (!pool.length || !recent.length || !ask) return { fresh: pool, rejected, judged: false, error: null }
  let verdicts = null
  let error = null
  for (let attempt = 1; attempt <= tries && !verdicts; attempt++) {
    try {
      verdicts = parseDedupe(await ask(dedupePrompt(pool, recent)), pool, recent)
    } catch (err) {
      error = err
    }
  }
  if (!verdicts) return { fresh: pool, rejected, judged: false, error }
  const fresh = []
  pool.forEach((c, i) => {
    const v = verdicts[i]
    if (v.dup) rejected.push({ title: c.title, sameAs: v.sameAs, why: v.why, by: 'ai' })
    else fresh.push(v.key ? { ...c, key: v.key } : c)
  })
  return { fresh, rejected, judged: true, error: null }
}
