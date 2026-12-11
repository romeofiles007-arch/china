/** หัวข้อที่ทำไปแล้ว + หัวข้อที่เคยเสนอ — ใช้กันไม่ให้ระบบเสนอ/เลือกเรื่องซ้ำ */
import { existsSync, readdirSync, readFileSync, writeFileSync, mkdirSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { ROOT } from './config.mjs'
import { situationOf, currentGenre } from '../../extension/prompts.js'

export function listDoneTitles() {
  const root = join(ROOT, 'projects')
  if (!existsSync(root)) return []
  const titles = []
  for (const entry of readdirSync(root, { withFileTypes: true })) {
    if (!entry.isDirectory() || entry.name.startsWith('_')) continue
    const file = join(root, entry.name, '01_script', 'title.txt')
    if (existsSync(file)) titles.push(readFileSync(file, 'utf8').trim())
  }
  return titles.filter(Boolean)
}

// ทุกครั้งที่ขอหัวข้อ ChatGPT เปิดแชตใหม่ จำไม่ได้ว่าเคยเสนออะไร → เก็บไว้เองแล้วส่งไปให้เลี่ยง
const SEEN_FILE = join(ROOT, 'projects', '_topic_history.json')
const SEEN_KEEP = 120

/** หัวข้อที่เคยเสนอ (ใหม่สุดก่อน) */
export function listSeenTitles() {
  try {
    return existsSync(SEEN_FILE) ? JSON.parse(readFileSync(SEEN_FILE, 'utf8')).map((x) => x.title).filter(Boolean) : []
  } catch {
    return []
  }
}

/**
 * สถานการณ์ + หลักธุรกิจแกนของคลิปล่าสุด (ใหม่สุดก่อน) — ให้คิดหัวข้อรอบถัดไปเลี่ยง
 * คลิปที่ทำก่อนมีระบบนี้ไม่มี theme → เดาสถานการณ์จากชื่อเรื่อง
 */
export function recentThemes(limit = 10) {
  const root = join(ROOT, 'projects')
  if (!existsSync(root)) return []
  const rows = []
  for (const entry of readdirSync(root, { withFileTypes: true })) {
    if (!entry.isDirectory() || entry.name.startsWith('_')) continue
    const dir = join(root, entry.name, '01_script')
    const titleFile = join(dir, 'title.txt')
    if (!existsSync(titleFile)) continue
    let theme = null
    try { theme = JSON.parse(readFileSync(join(dir, 'topics_scored.json'), 'utf8'))?.chosen?.theme ?? null } catch {}
    const title = readFileSync(titleFile, 'utf8').trim()
    rows.push({ at: statSync(titleFile).mtimeMs, area: theme?.area ?? situationOf(title), dhamma: theme?.dhamma ?? null })
  }
  return rows.sort((a, b) => b.at - a.at).slice(0, limit).map(({ area, dhamma }) => ({ area, dhamma }))
}

/** theme ของคลิป (จากตอนคิดหัวข้อ) — ไม่มี = null */
export function themeOf(slug) {
  try {
    return JSON.parse(readFileSync(join(ROOT, 'projects', slug, '01_script', 'topics_scored.json'), 'utf8'))?.chosen?.theme ?? null
  } catch {
    return null
  }
}

/** โครงเรื่องของคลิป (จากตอนคิดหัวข้อ) — ไม่มี = null */
export function plotOf(slug) {
  try {
    const plot = JSON.parse(readFileSync(join(ROOT, 'projects', slug, '01_script', 'topics_scored.json'), 'utf8'))?.chosen?.plot
    return typeof plot === 'string' && plot.trim() ? plot.trim() : null
  } catch {
    return null
  }
}

/**
 * หัวข้อที่ผู้ใช้เลือกจากรายการที่แผงข้างเสนอ → { genre ที่ใช้ทำคลิป, chosen ที่เขียนลง topics_scored.json }
 * แผงเลือกหมวดเอง = ใช้หมวดของแผง (รวมโหมดผู้เล่าเรื่อง) · แผงคละ = หมวดของแถว (ชื่อเก่าก็แปลงให้) อ่านไม่ออก = mix
 * theme เก็บรูปเดิม { area, dhamma } — themeOf / recentThemes / ตัวกันเรื่องซ้ำอ่านจากตรงนี้
 */
export function panelPick({ title, key, theme, plot, genre: rowGenre } = {}, panelGenre = 'mix') {
  const genre = currentGenre(panelGenre) ?? currentGenre(rowGenre) ?? 'mix'
  const text = (v, max = 120) => (typeof v === 'string' && v.trim() ? v.trim().slice(0, max) : null)
  const chosen = { title: String(title ?? '').trim(), key: text(key), genre }
  // โครงเรื่องจากขั้นหัวข้อ — บทต้องเขียนตามนี้ (plotOf) และตัวกันซ้ำรอบถัดไปเทียบโครงเรื่องได้
  if (text(plot, 400)) chosen.plot = text(plot, 400)
  if (theme && typeof theme === 'object' && (text(theme.area) || text(theme.dhamma))) chosen.theme = { area: text(theme.area), dhamma: text(theme.dhamma) }
  return { genre, chosen }
}

export function addSeenTitles(titles) {
  const now = Date.now()
  const old = existsSync(SEEN_FILE) ? (() => { try { return JSON.parse(readFileSync(SEEN_FILE, 'utf8')) } catch { return [] } })() : []
  const fresh = titles.map((title) => String(title ?? '').trim()).filter(Boolean)
  const merged = [...fresh.map((title) => ({ title, at: now })), ...old.filter((x) => !fresh.includes(x.title))].slice(0, SEEN_KEEP)
  mkdirSync(join(ROOT, 'projects'), { recursive: true })
  writeFileSync(SEEN_FILE, JSON.stringify(merged, null, 1))
  return merged.length
}
