import { geminiChat, writerOf, trimForWebWriter } from './gemini_text.mjs'
import { runJob } from './bridge.mjs'

export function geminiWriter(config) {
  const kind = writerOf(config)
  if (kind === 'gemini') {
    const chat = geminiChat({ model: config.script.geminiModel })
    return { name: 'Gemini API', ask: (prompt, { newChat = true, timeoutMs } = {}) => chat.ask(prompt, { newChat, timeoutMs }) }
  }
  if (kind !== 'gemini-web') return null
  return geminiWeb()
}

/** แท็บ gemini.google.com ผ่านส่วนขยาย — ผู้เขียนตามตั้งค่า gemini-web และตัวแทน ChatGPT เมื่อ ChatGPT เกินโควตา */
export function geminiWeb() {
  return {
    name: 'Gemini เว็บ',
    async ask(prompt, { newChat = true, label = 'Gemini เว็บ', timeoutMs = 25 * 60_000, tries = 2, storyActor, storyRunId } = {}) {
      let lastError
      // ลองใหม่เมื่อหน้าเว็บค้าง/ตอบไม่สำเร็จชั่วคราว · ติดโควตาหรือยังไม่ล็อกอิน ลองซ้ำไม่ช่วย
      for (let attempt = 1; attempt <= tries; attempt++) {
        try {
          const result = await runJob({ agent: 'gemini', kind: 'prompt', label, payload: { prompt: trimForWebWriter(prompt), newChat, storyActor, storyRunId }, timeoutMs })
          if (result?.text?.trim()) return result.text
          lastError = new Error('Gemini เว็บตอบกลับว่าง')
        } catch (err) {
          lastError = err
        }
        if (/โควตา|ลงชื่อเข้าใช้/.test(lastError.message) || !newChat || attempt === tries) break
        await new Promise((r) => setTimeout(r, 30_000))
      }
      throw lastError
    },
  }
}
