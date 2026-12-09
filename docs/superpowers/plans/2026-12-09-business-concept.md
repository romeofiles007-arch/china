# เปลี่ยนเนื้อหาเป็นนิทานธุรกิจจีนโบราณ — แผนลงมือ

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** เปลี่ยนเนื้อหาของ "ตำนานจีน Auto" จากวรรณกรรม/ปรัชญา/นิทานจีน เป็นนิทานพ่อค้าจีนโบราณที่ถอดหลักธุรกิจหนึ่งข้อต่อคลิป แล้วปิดด้วยข้อคิดสั้นๆ ที่ลงมือทำได้ โดยค่าที่ผู้ใช้บันทึกไว้ด้วยหมวดเก่ายังใช้ได้

**Architecture:** กติกาเนื้อหาทั้งหมดอยู่ใน `extension/prompts.js` (ใช้ร่วมกันทั้งแผงข้างและ pipeline) และ Blueprint `extension/VDO Concept.txt` — แทนที่ข้อมูลและข้อความเดิมในที่เดิม ไม่เพิ่มโมดูลใหม่ · การย้ายหมวดเก่าใช้ตาราง `RETIRED_GENRES` ตัวเดียว ผ่าน `categoryOf()` ที่ทุกที่เรียกอยู่แล้ว แล้วแปลงค่าที่เก็บไว้ตอนโหลด (config, บัญชีเพจ, คิวโพสต์, ตั้งค่าผลิตต่อเนื่อง)

**Tech Stack:** Node ESM (`.mjs`), Chrome MV3 extension (ES modules), ไม่มี framework, ทดสอบด้วย `node:assert` / `node:test`

**Spec:** `docs/superpowers/specs/2026-12-09-business-concept-design.md`

## Global Constraints

- หมวดใหม่: `trade` = `หมวด 1 · ค้าขายและการตลาด` · `money` = `หมวด 2 · เงิน ออม และลงทุน` · `mindset` = `หมวด 3 · วิธีคิดและนิสัยคนสำเร็จ` · `self` ชื่อเดิม `ผู้เล่าเรื่อง (ตัวเราเอง)` (exclusive)
- คู่ย้ายหมวดเก่า: `sanguo→trade` · `sage→mindset` · `tale→money` · ยุคธรรมะ `buddha→trade` · `monk→mindset` · `dhamma→money`
- ห้ามชื่อหนังสือหรือผู้เขียนตำราธุรกิจในข้อความใดๆ ที่ส่งให้ AI (prompt, Blueprint, รายการหลัก) — รวมถึงในกฎที่ "ห้าม" ด้วย
- ข้อคิดปิดท้าย 2–3 บรรทัด บรรทัดละ 6–14 คำ ต้องลงมือทำได้ · "คุณ" ใช้ได้เฉพาะช่วงข้อคิดและประโยคชวนคุย
- บุคคลจริงไม่เกิน 1 ใน 5 หัวข้อของแต่ละชุด
- Blueprint V7: ขึ้นต้นด้วย `V7 นิทานธุรกิจจีนโบราณ` · คงหัวข้อ `### OUTPUT 4 —` และ `## 4. สูตร Hook` ตรงตัว · ทั้งไฟล์ไม่เกิน 29,110 ตัวอักษร (ขนาด V6) · prompt บทหลัง `trimForWebWriter` ไม่เกิน 32,500 ตัวอักษร
- `export const CONCEPT = 'business'` ใน `extension/prompts.js` — คลิปใหม่บันทึก `profile.concept = CONCEPT`
- ข้อมูล theme ที่บันทึกในไฟล์คงชื่อฟิลด์ `{ area, dhamma }` (area = สถานการณ์, dhamma = หลักธุรกิจ) — กันอ่านไฟล์เก่าพัง
- ห้ามแตะ: ตัวละคร 5 แผนก, ลายเส้น, ไอคอน (รวม path `icons/category-sanguo.png`), ภาพฉาก, ชุดสี, ชื่อแอป, bridge/Flow/TTS/render/การโพสต์, แนว `mood`
- ข้อความ UI และ prompt เป็นภาษาไทย · ไม่อ่านหรือเปิดเผย `.env` / `settings_local.json`
- ทุก task จบด้วยเทสต์ที่ task นั้นแตะผ่าน · task สุดท้ายรันทุกไฟล์ `scripts/test-*.mjs` ด้วย node และ `npm run check`

## Review Focus

1. **เพจที่ตั้งตัวกรองหมวดไว้ด้วยชื่อเก่า** (`หมวด 1 · วรรณกรรมจีน & วีรบุรุษ`) — ต้องกลายเป็นชื่อใหม่ ไม่ใช่ถูกทิ้งจนเพจรับทุกคลิป → เทสต์ใน Task 2
2. **ตั้งค่าผลิตต่อเนื่องที่มีสัดส่วนหมวดเก่า** `{ sanguo: 50, sage: 30, tale: 20 }` — ต้องได้ `{ trade: 50, mindset: 30, money: 20 }` ไม่ใช่สัดส่วนหายแล้วคละเท่าๆ กัน → เทสต์ใน Task 2
3. **คลิปเก่าที่ทำค้างไว้แล้วกดทำต่อ** (โปรไฟล์ `{ category: 'sanguo', narration: 'history', figure: { name: 'ขงเบ้ง (จูกัดเหลียง)' } }`) — สร้าง prompt บทได้ไม่ error และใช้กติกาใหม่ → เทสต์ใน Task 6
4. **โหมด Gemini เว็บ** — prompt บทของทุกหมวด (รวม `self`) หลังตัดแล้วต้องไม่เกิน 32,500 ตัวอักษร ไม่งั้นท้าย prompt (กติกาตอนจบ) ถูกตัดเงียบๆ → เทสต์ใน Task 7
5. **หมวดที่ไม่มีหลักผูก** (`self`, หรือชุดที่หลักของหมวดนั้นถูกใช้หมดแล้ว) — `pickThemes` ยังต้องคืนครบ 5 คู่ ไม่มีช่องว่าง → เทสต์ใน Task 4

---

### Task 1: หมวดใหม่ ตารางย้ายรหัส และโปรไฟล์คลิป

**Files:**
- Modify: `extension/prompts.js` — `CATEGORIES` (บรรทัด ~30–64), `RETIRED_GENRES` (~70), เพิ่ม `CONCEPT`
- Modify: `pipeline/lib/clip_profile.mjs` — `LEGACY_CATEGORY`, `detectCategory`, ลบ `SANGUO_WORDS`/`SAGE_WORDS`, `ensureProfile`
- Modify: `extension/category-themes.js` — คีย์ `trade`/`money`/`mindset` (สีเดิม: sanguo→trade, sage→mindset, tale→money), `self` อิงสีของ `mindset`, fallback `themeForGenre` เป็น `money`
- Create: `scripts/test-business-categories.mjs`
- Modify: `scripts/test-category-themes.mjs` ตามคีย์ใหม่

**Interfaces:**
- Produces: `CONCEPT: 'business'` · `CATEGORIES[].id ∈ trade|money|mindset|self` · `RETIRED_GENRES: Record<string, id>` มีทั้งชื่อไทยเก่าทุกชื่อ (`หมวด 1 · วรรณกรรมจีน & วีรบุรุษ`, `หมวด 2 · ปรัชญาจีนโบราณ`, `หมวด 3 · ตำนานจอมยุทธ์ & นิทานจีน`, `หมวด 1 · สามก๊ก & วีรบุรุษจีน`) และรหัสเก่าทุกตัว (`sanguo`, `sage`, `tale`, `buddha`, `monk`, `dhamma`) · `categoryOf(oldNameOrId)` คืนหมวดใหม่ · `currentGenre(value): string|null` = `categoryOf(value)?.name ?? null`

- [ ] **Step 1: เขียนเทสต์ที่ต้องล้ม** ใน `scripts/test-business-categories.mjs` (ใช้ `node:test`)

```js
test('หมวดใหม่ 3 หมวด + self', () => {
  assert.deepEqual(CATEGORIES.map((c) => c.id), ['trade', 'money', 'mindset', 'self'])
  assert.deepEqual(MIX_GENRES, ['หมวด 1 · ค้าขายและการตลาด', 'หมวด 2 · เงิน ออม และลงทุน', 'หมวด 3 · วิธีคิดและนิสัยคนสำเร็จ'])
  assert.equal(CONCEPT, 'business')
})
test('ชื่อและรหัสเก่าทุกแบบ → หมวดใหม่', () => {
  for (const [old, id] of [['sanguo', 'trade'], ['sage', 'mindset'], ['tale', 'money'], ['buddha', 'trade'], ['monk', 'mindset'], ['dhamma', 'money'],
    ['หมวด 1 · วรรณกรรมจีน & วีรบุรุษ', 'trade'], ['หมวด 2 · ปรัชญาจีนโบราณ', 'mindset'], ['หมวด 3 · ตำนานจอมยุทธ์ & นิทานจีน', 'money'], ['หมวด 1 · สามก๊ก & วีรบุรุษจีน', 'trade']])
    assert.equal(categoryOf(old)?.id, id, old)
  assert.equal(currentGenre('หมวด 2 · ปรัชญาจีนโบราณ'), 'หมวด 3 · วิธีคิดและนิสัยคนสำเร็จ')
  assert.equal(currentGenre('mix'), null)
  assert.equal(currentGenre('อะไรก็ไม่รู้'), null)
})
test('migrateProfile ย้ายรหัสเก่าและของยุคธรรมะ', () => {
  assert.equal(migrateProfile({ category: 'sanguo' }).category, 'trade')
  assert.equal(migrateProfile({ category: 'buddha' }).category, 'trade')
  assert.equal(migrateProfile({ category: 'tale' }).category, 'money')
})
test('detectCategory เดาจากคำในชื่อเรื่อง', () => {
  assert.equal(detectCategory('เถ้าแก่ที่ไม่ยอมกู้เงินแม้ร้านจะเจ๊ง'), 'money')
  assert.equal(detectCategory('ลูกจ้างที่ตื่นตีสี่ทุกวันจนเป็นนิสัย'), 'mindset')
  assert.equal(detectCategory('ร้านชาที่ขายแพงกว่าข้างๆ สามเท่า'), 'trade')
})
```

- [ ] **Step 2: รัน `node --test scripts/test-business-categories.mjs`** — ต้องล้ม (ไม่มี `CONCEPT` / `currentGenre`, รหัสยังเป็น sanguo)
- [ ] **Step 3: แก้ `CATEGORIES`** เป็น 4 หมวดตาม Global Constraints · `topics` ของแต่ละหมวดเขียนตามตารางในสเปกข้อ 1 (ตัวเอกแต่งขึ้น ชื่อจีนอ่านง่าย อาชีพชัด) · `self.topics` = เจ้าของช่องเล่านิทานพ่อค้าจีนโบราณที่ซ่อนหลักธุรกิจ/การเงินด้วยตัวเอง · ลบ `storyTopics` · แก้คอมเมนต์หัว `CATEGORIES`
- [ ] **Step 4: ขยาย `RETIRED_GENRES`** ตาม Interfaces, เพิ่ม `export const CONCEPT = 'business'` และ `export const currentGenre = (value) => categoryOf(value)?.name ?? null`
- [ ] **Step 5: `clip_profile.mjs`** — `LEGACY_CATEGORY = { buddha: 'trade', monk: 'mindset', dhamma: 'money', sanguo: 'trade', sage: 'mindset', tale: 'money' }` · `detectCategory(title)`: บุคคลในชื่อเรื่อง → `figure.cat` · `/เงิน|ออม|หนี้|ลงทุน|ทอง|ดอกเบี้ย|กู้|มรดก|รวย/` → `money` · `/นิสัย|วินัย|ตัดสินใจ|ล้มเหลว|ผู้นำ|ใจ|เวลา/` → `mindset` · อื่นๆ → `trade` · ลบ `SANGUO_WORDS`, `SAGE_WORDS` · `ensureProfile` ใส่ `concept: CONCEPT` ในโปรไฟล์ใหม่ · แก้คอมเมนต์หัวไฟล์
- [ ] **Step 6: `category-themes.js`** ตาม Files ข้างบน · `title` ของแต่ละหมวดเป็นชื่อหมวดใหม่ (ไม่มีคำ "หมวด n ·")
- [ ] **Step 7: รัน `node --test scripts/test-business-categories.mjs` และ `node scripts/test-category-themes.mjs`** (แก้เทสต์หลังให้ใช้คีย์ใหม่) — ผ่าน
- [ ] **Step 8: Commit** `feat: หมวดคลิปแนวธุรกิจ 3 หมวด + ย้ายรหัสหมวดเก่า`

---

### Task 2: แปลงชื่อหมวดเก่าที่บันทึกไว้

**Files:**
- Modify: `pipeline/lib/config.mjs` — `loadConfig()`
- Modify: `pipeline/lib/posting.mjs` — `loadAccounts()`, `loadQueue()`, `cleanCategories`
- Modify: `bridge/production.js` — ที่อ่าน `genreShare` (บรรทัด ~90–96) และคอมเมนต์ `{ buddha: %, … }`
- Test: `scripts/test-business-categories.mjs` (ต่อจาก Task 1)

**Interfaces:**
- Consumes: `currentGenre`, `categoryOf` จาก Task 1
- Produces: `cleanCategories(list)` แปลงผ่าน `currentGenre` ก่อนกรอง · `loadAccounts()` คืน `categories` ที่แปลงแล้วทุกบัญชี (facebook/youtube/tiktok) · `loadQueue()` คืน `item.category` ที่แปลงแล้ว (ชื่อที่แปลงไม่ได้คงค่าเดิม) · `loadConfig().script.genre` แปลงแล้ว (`'mix'` คงเดิม) · `genreShare` ที่คีย์เป็นรหัสเก่าถูกย้ายไปรหัสใหม่ (รวมค่าถ้าชนกัน)

- [ ] **Step 1: เขียนเทสต์ที่ต้องล้ม** — ใช้ `POSTING_DIR` ชี้โฟลเดอร์ชั่วคราว (ดูแบบใน `scripts/test-posting-targets.mjs`)

```js
test('ตัวกรองหมวดของเพจ: ชื่อเก่า → ชื่อใหม่ ไม่ถูกทิ้ง', () => {
  assert.deepEqual(cleanCategories(['หมวด 1 · วรรณกรรมจีน & วีรบุรุษ', 'หมวด 3 · ตำนานจอมยุทธ์ & นิทานจีน', 'ขยะ']),
    ['หมวด 1 · ค้าขายและการตลาด', 'หมวด 2 · เงิน ออม และลงทุน'])
})
test('loadAccounts/loadQueue แปลงชื่อหมวดเก่า', () => {
  // เขียน accounts.json ที่มี facebook[0].categories = ['หมวด 2 · ปรัชญาจีนโบราณ'] และ queue.json ที่มี [{ id: 'q1', category: 'หมวด 1 · วรรณกรรมจีน & วีรบุรุษ' }]
  assert.deepEqual(loadAccounts().facebook[0].categories, ['หมวด 3 · วิธีคิดและนิสัยคนสำเร็จ'])
  assert.equal(loadQueue()[0].category, 'หมวด 1 · ค้าขายและการตลาด')
})
test('สัดส่วนหมวดผลิตต่อเนื่อง: รหัสเก่า → รหัสใหม่', () => {
  assert.deepEqual(cleanSettings({}, { ...DEFAULT_SETTINGS, genreShare: { sanguo: 50, sage: 30, tale: 20 } }).genreShare, { trade: 50, mindset: 30, money: 20 })
})
```

  `cleanSettings` และ `DEFAULT_SETTINGS` export อยู่แล้วใน `bridge/production.js` — ย้ายคีย์เก่าใน `cleanSettings` ก่อนบรรทัด `s.genreShare = { ...(s.genreShare ?? {}) }`

- [ ] **Step 2: รันเทสต์** — ล้ม
- [ ] **Step 3: ทำให้ผ่าน** ตาม Interfaces · `loadConfig` แปลงเฉพาะตอนอ่าน ไม่เขียนไฟล์กลับ
- [ ] **Step 4: รัน `node --test scripts/test-business-categories.mjs`, `node scripts/test-posting-targets.mjs`, `node scripts/test-posting-approveall.mjs`, `node scripts/test-production-pages.mjs`, `node scripts/test-production-panel.mjs`** — แก้ค่าในเทสต์เดิมที่ใช้ชื่อ/รหัสหมวดเก่าเป็นของใหม่ (พฤติกรรมเดิมต้องยังผ่าน) — ผ่านทั้งหมด
- [ ] **Step 5: Commit** `feat: แปลงหมวดเก่าในเพจ คิวโพสต์ ตั้งค่าคลิป และสัดส่วนหมวด`

---

### Task 3: พ่อค้าจริงแทนบุคคลจีนเดิม + โควตา + กระจายเรื่อง

**Files:**
- Modify: `extension/prompts.js` — `FIGURES`, ลบ `CLASSIC_WORKS` / `WORKS_RULE`, `figuresOf`, `spreadRule`, `pickVaried`, `genreRule`
- Modify: `pipeline/autopilot.mjs` (ถ้าต้องตามลายเซ็นใหม่)
- Modify: `scripts/test-topic-guard.mjs` — เลิก import `CLASSIC_WORKS`, เปลี่ยนตัวอย่างเป็นเรื่องธุรกิจ
- Create: `scripts/test-business-topics.mjs`

**Interfaces:**
- Produces: `FIGURES: Array<{ cat: 'trade'|'money'|'mindset', name, aka: string[], wiki }>` (ไม่มี `work`) · `spreadRule(recentTitles): string` — ห้ามบุคคลจาก 3 คลิปล่าสุด + ห้ามบุคคลที่ใช้ ≥2 ครั้งใน 30 คลิป · `pickVaried(topics, recentTitles)` — หักเฉพาะคนเดียวกับ 5 คลิปล่าสุด −30 · `genreRule(genre, genres = pickGenres(genre))` รับลำดับหมวดจากข้างนอกได้

- [ ] **Step 1: ตรวจรายชื่อพ่อค้า** — สำหรับ ฟ่านหลี่ (เถาจูกง), ลฺหวี่ ปู้เหวย์ (ลิบุ๋นอุ้ย), จื่อก้ง, ไป๋กุย, หูเสฺวี่ยเหยียน และคนอื่นที่หาได้: เรียก `https://th.wikipedia.org/w/api.php?action=query&format=json&redirects=1&titles=<ชื่อ>` (ใช้ UA เดียวกับ `clip_profile.mjs`) ตัดคนที่ไม่มีหน้า · กำหนด `cat` ตามเรื่องที่ดัง · บันทึกผลตรวจ (ชื่อ → ชื่อหน้า) เป็นคอมเมนต์เหนือ `FIGURES`
- [ ] **Step 2: เขียนเทสต์ที่ต้องล้ม**

```js
test('FIGURES เป็นพ่อค้า ไม่มีบุคคลจีนเดิม', () => {
  assert.ok(FIGURES.length >= 3)
  for (const f of FIGURES) { assert.ok(['trade', 'money', 'mindset'].includes(f.cat)); assert.equal(f.work, undefined) }
  assert.equal(figureInTitle('ขงเบ้งยืมลูกธนู'), null)
})
test('genreRule: ตัวเอกแต่งขึ้นเป็นหลัก บุคคลจริงไม่เกิน 1 ข้อ', () => {
  const p = topicsPrompt('BP', { genre: 'mix' })
  assert.match(p, /ไม่เกิน 1 ข้อ/)
  assert.doesNotMatch(p, /เลือกจากรายชื่อนี้เท่านั้น|สามก๊ก|ไซอิ๋ว|วรรณกรรม/)
})
test('spreadRule ห้ามบุคคลที่เพิ่งใช้ · ไม่มีบุคคล = ว่าง', () => {
  const name = FIGURES[0].aka[0]
  assert.match(spreadRule([`${name}กับเงินก้อนสุดท้าย`]), new RegExp(FIGURES[0].name.replace(/[()]/g, '\\$&')))
  assert.equal(spreadRule(['เถ้าแก่หลิวกับร้านชา', 'ป้าเหมยขายผ้า']), '')
})
test('pickVaried หักคะแนนคนเดิม ไม่ตัดข้อทิ้ง', () => {
  const t = [{ title: `${FIGURES[0].aka[0]}ขายเกลือ`, score: 90 }, { title: 'อาเฮงเปิดโรงจำนำ', score: 80 }]
  assert.deepEqual(pickVaried(t, [`${FIGURES[0].aka[0]}คืนเงิน`]).map((x) => x.score), [80, 90])
})
```

- [ ] **Step 3: รัน `node --test scripts/test-business-topics.mjs`** — ล้ม
- [ ] **Step 4: ทำให้ผ่าน** ตาม Interfaces · roster ใน `genreRule` เขียนว่า "ตัวเอกแต่งขึ้นเป็นหลัก ใช้บุคคลจากรายชื่อนี้ได้ไม่เกิน 1 ข้อในชุด (เขียนชื่อตามนี้)" · หมวดที่ไม่มีบุคคลไม่ต้องมี roster · ข้อความหัว/ท้ายของ `genreRule` ไม่อ้างเรื่องจีนเดิม
- [ ] **Step 5: รัน `node --test scripts/test-business-topics.mjs` และ `node scripts/test-topic-guard.mjs`** — ผ่าน
- [ ] **Step 6: Commit** `feat: พ่อค้าจีนโบราณจริงแทนบุคคลวรรณกรรม + โควตาไม่เกิน 1 ใน 5`

---

### Task 4: หลักธุรกิจ สถานการณ์ และ prompt หัวข้อ

**Files:**
- Modify: `extension/prompts.js` — แทน `LIFE_AREAS`→`BUSINESS_SITUATIONS`, `WISDOM_POINTS`→`BUSINESS_PRINCIPLES`, `lifeAreaOf`→`situationOf`, `parseTheme`, `pickThemes`, `themeRule`, `ANGLES`, ลบ `STORY_ANGLES`, `STORY_TITLE_RULE` (ตัวอย่าง), `topicsPrompt`, `scoredTopicsPrompt`
- Modify: `pipeline/lib/prompts.mjs` — `scoredTopicsPrompt` ส่ง `recent`
- Modify: `pipeline/lib/topics.mjs` — ใช้ `situationOf`
- Modify: `extension/sidepanel.js:1577` — เลิกส่ง `narration`
- Test: `scripts/test-business-topics.mjs`, `scripts/test-story-titles.mjs`

**Interfaces:**
- Consumes: `pickGenres`, `genreRule(genre, genres)` จาก Task 3
- Produces: `BUSINESS_PRINCIPLES: Array<{ name: string, cat: 'trade'|'money'|'mindset' }>` 40–50 ข้อ ทุกหมวด ≥10 ข้อ · `BUSINESS_SITUATIONS: Array<{ name, keys: string[] }>` ~20 ข้อ · `situationOf(title): string|null` · `parseTheme(text): { area, dhamma }` · `pickThemes(n = 5, recent = [], cats = []): Array<{ area, dhamma }>` — ข้อที่ i เลือกหลักที่ `cat === cats[i]` ที่ยังไม่ใช้ก่อน, ไม่มี → หลักหมวดอื่นที่ยังไม่ใช้, ไม่มีอีก → หลักที่ใช้นานที่สุด · ไม่ซ้ำกันในชุด · `scoredTopicsPrompt(blueprint, { titleLanguage, minutes, avoid, seen, genre, themes, recent = [], mood, insights })` — สุ่ม `pickGenres(genre)` ครั้งเดียวแล้วใช้ทั้งกับ `genreRule` และ `pickThemes` (ไม่มีพารามิเตอร์ `narration` แล้ว)

- [ ] **Step 1: เขียนเทสต์ที่ต้องล้ม**

```js
test('หลักธุรกิจครบทุกหมวด ไม่มีชื่อหนังสือ/ผู้เขียน', () => {
  for (const cat of ['trade', 'money', 'mindset']) assert.ok(BUSINESS_PRINCIPLES.filter((p) => p.cat === cat).length >= 10, cat)
  const all = JSON.stringify([BUSINESS_PRINCIPLES, BUSINESS_SITUATIONS, ANGLES])
  for (const re of BOOK_NAMES) assert.doesNotMatch(all, re)
})
test('pickThemes เลือกหลักตรงหมวดของแต่ละข้อ ไม่ซ้ำ', () => {
  const t = pickThemes(5, [], ['money', 'money', 'trade', 'mindset', 'trade'])
  const cat = (name) => BUSINESS_PRINCIPLES.find((p) => p.name === name).cat
  assert.deepEqual(t.map((x) => cat(x.dhamma)), ['money', 'money', 'trade', 'mindset', 'trade'])
  assert.equal(new Set(t.map((x) => x.dhamma)).size, 5)
})
test('pickThemes ครบ 5 เสมอ — self ไม่มีหลักผูก / หลักของหมวดถูกใช้หมดแล้ว', () => {
  assert.equal(pickThemes(5, [], Array(5).fill('self')).filter((x) => x.area && x.dhamma).length, 5)
  const usedAllMoney = BUSINESS_PRINCIPLES.filter((p) => p.cat === 'money').map((p) => ({ dhamma: p.name }))
  assert.equal(pickThemes(5, usedAllMoney, Array(5).fill('money')).filter((x) => x.dhamma).length, 5)
})
test('prompt หัวข้อ: นิทานธุรกิจ สถานการณ์/หลักธุรกิจแกน คะแนน Search แนวธุรกิจ', () => {
  const p = scoredTopicsPrompt('BP', { genre: 'mix', recent: [] })
  assert.match(p, /นิทานธุรกิจจีนโบราณ/)
  assert.match(p, /สถานการณ์ \/ หลักธุรกิจแกน/)
  assert.doesNotMatch(p, /ซีรีส์จีน|เทศกาลจีน|ด้านชีวิต|หลักคิดแกน/)
})
```

  `BOOK_NAMES` ประกาศในไฟล์เทสต์: `/rich dad|atomic habits|kiyosaki|covey|carnegie|7 habits|cashflow quadrant|พ่อรวยสอนลูก|คิโยซากิ|โควีย์|คาร์เนกี|อะตอมมิก/i` (Task 6–7 ใช้ซ้ำ — export จากไฟล์เทสต์ไม่ได้ ให้คัดลอก)

- [ ] **Step 2: รันเทสต์** — ล้ม
- [ ] **Step 3: เขียนรายการ** `BUSINESS_PRINCIPLES` / `BUSINESS_SITUATIONS` ตามสเปกข้อ 2 (ถ้อยคำเต็มเป็นของผู้ลงมือ) · `ANGLES` ใหม่เป็นมุมเล่าการค้า (สเปกข้อ 3) ไม่มีชื่อบุคคล · `STORY_TITLE_RULE` คงกฎ เปลี่ยนตัวอย่าง "ใช่/ไม่ใช่" เป็นเรื่องธุรกิจ (เช่น ใช่: "เถ้าแก่ที่ขายชาแพงกว่าร้านข้างๆ สามเท่า แต่ลูกค้าต่อคิวทุกเช้า" · ไม่ใช่: "5 วิธีตั้งราคาให้รวย")
- [ ] **Step 4: แก้ `pickThemes` / `themeRule` / `parseTheme` / `scoredTopicsPrompt` / `topicsPrompt`** ตาม Interfaces · ข้อความ: "เสนอ 5 หัวข้อ viral ที่ทำเป็นคลิปนิทานธุรกิจจีนโบราณ…" · Search = "คนทำธุรกิจ คนอยากมีรายได้เสริม และคนอยากจัดการเงินสนใจต่อเนื่องแค่ไหน" · Theme = "สถานการณ์ / หลักธุรกิจแกน" · `themeRule` บอกให้ตัวเอกเจอสถานการณ์นั้นและหลักธุรกิจโผล่ออกมาจากการตัดสินใจของตัวเอก · `headerColumns` regex ของ theme รับคำ `สถานการณ์|หลักธุรกิจ` เพิ่ม
- [ ] **Step 5: ผู้เรียก** — `pipeline/lib/prompts.mjs`: `recent: recentThemes()` แทน `themes: pickThemes(...)`, เลิกส่ง `narration` · `topics.mjs` ใช้ `situationOf` · `sidepanel.js` เลิกส่ง `narration`
- [ ] **Step 6: รัน `node --test scripts/test-business-topics.mjs` และ `node scripts/test-story-titles.mjs`** (แก้ตัวอย่างในเทสต์หลังเป็นเรื่องธุรกิจ) — ผ่าน
- [ ] **Step 7: Commit** `feat: หลักธุรกิจและสถานการณ์ต่อหัวข้อ ผูกหลักตามหมวด`

---

### Task 5: เอาตัวเลือก "วิธีเล่า หมวด 1" ออก

**Files:**
- Modify: `extension/prompts.js` — ลบ `NARRATIONS`
- Modify: `pipeline/lib/clip_profile.mjs` — `clipStyle` คืนแค่ `{ artStyle }`, ลบ `HISTORY_TITLE`/`NOVEL_TITLE`/`LEGACY_NARRATION`, log ไม่พิมพ์วิธีเล่า
- Modify: `bridge/ui.js` — import, บรรทัด ~979, ~1024, ~1043
- Modify: `bridge/production.js` — `random.narration`, `CLIP_NARRATION`
- Modify: `extension/sidepanel.html` — `prodRandNarration` (~427), `clipNarration` + hint (~600–602) · `extension/sidepanel.js` — ~1644, ~1904, ~3867, ~3879, ~4021
- Test: `scripts/test-production-panel.mjs`, `scripts/test-art-style.mjs`

**Interfaces:**
- Produces: ไม่มี `NARRATIONS`, ไม่มี `profile.narration` ในคลิปใหม่ · ค่า `config.script.narration` / `random.narration` ที่บันทึกไว้ถูกมองข้าม (ไม่ error)

- [ ] **Step 1: เขียนเทสต์ที่ต้องล้ม** — ใน `scripts/test-production-panel.mjs`: `pickClip` ที่ตั้ง `random.narration: true` ต้องไม่มี `CLIP_NARRATION` ใน `env` · แหล่ง `sidepanel.html` ไม่มี `prodRandNarration` และ `clipNarration` · `prompts.js` ไม่ export `NARRATIONS`
- [ ] **Step 2: รัน** — ล้ม
- [ ] **Step 3: ลบตาม Files** · ไม่ต้องทำ migration ไฟล์ — แค่ไม่อ่าน
- [ ] **Step 4: รัน `node scripts/test-production-panel.mjs`, `node scripts/test-art-style.mjs`, `node scripts/test-bridge.mjs`** — ผ่าน
- [ ] **Step 5: Commit** `refactor: เลิกตัวเลือกวิธีเล่าหมวด 1 (แนวใหม่มีวิธีเล่าแบบเดียว)`

---

### Task 6: บท — สไตล์ธุรกิจ ข้อคิดปิดท้าย และตัวตรวจ

**Files:**
- Modify: `extension/prompts.js` — `LANG[*].person`, `STORY_CRAFT`, เพิ่ม `BUSINESS_STYLE` + `BUSINESS_ENDING`, ลบ `NOVEL_STYLE`/`HISTORY_STYLE`/`STORY_ENDING`/`LESSON_TAIL`/`endsWithLesson`, `tellsAsYou`, `scriptThemeRule`, `scriptPrompt`, `categoryRule` (ลบบรรทัดเฉพาะ sanguo/tale, คำ "วรรณกรรม/ประวัติศาสตร์" ในข้อความภาพบุคคล), `selfRule`, `SELF_STYLE`, `ZH_RULES` (ตัวอย่างชื่อ/ศัพท์), `HAPPY_*` ถ้าอ้างเรื่องจีนเดิม
- Modify: `pipeline/lib/prompts.mjs` — เลิก re-export `endsWithLesson`
- Modify: `pipeline/autopilot.mjs` — ลบ import และเงื่อนไข `endsWithLesson` (~490)
- Create: `scripts/test-business-script.mjs`
- Modify/ลบ: `scripts/test-story-ending.mjs` → ย้ายเทสต์ที่ยังใช้ได้ไป `test-business-script.mjs` แล้วลบไฟล์ · `scripts/test-script-guard.mjs`, `scripts/test-story-craft.mjs` ตามพฤติกรรมใหม่

**Interfaces:**
- Produces: `BUSINESS_ENDING: string` (export) · `tellsAsYou(script)` ไม่นับ 5 บรรทัดท้าย · `scriptPrompt(...)` ลายเซ็นเดิม ใส่ `BUSINESS_STYLE` สำหรับ trade/money/mindset (ทุกภาษา) และ `SELF_STYLE` สำหรับ self · ทุกหมวดใส่ `BUSINESS_ENDING`

- [ ] **Step 1: เขียนเทสต์ที่ต้องล้ม**

```js
const PROFILES = { trade: { category: 'trade' }, money: { category: 'money' }, mindset: { category: 'mindset' },
  self: { category: 'self', self: { name: 'ทดสอบ' } },
  oldResumed: migrateProfile({ category: 'sanguo', narration: 'history', figure: { name: 'ขงเบ้ง (จูกัดเหลียง)' } }) }
for (const [name, profile] of Object.entries(PROFILES)) test(`prompt บท (${name}): มีข้อคิดปิดท้าย ไม่มีสไตล์จีนเดิม ไม่มีชื่อหนังสือ`, () => {
  for (const language of ['th', 'en', 'zh']) {
    const p = scriptPrompt(BLUEPRINT, 'เถ้าแก่หลิวกับเหรียญอีแปะสามสิบอัน', { language, targetMinutes: 1, profile, theme: { area: BUSINESS_SITUATIONS[0].name, dhamma: BUSINESS_PRINCIPLES[0].name } })
    assert.ok(p.includes(BUSINESS_ENDING))
    assert.doesNotMatch(p, /ห้ามถอดข้อคิด|ไม่ถอดบทเรียน|สามก๊ก|ไซอิ๋ว|บู๊สง|ม่อจื๊อ|วรรณกรรมจีนคลาสสิก/)
    for (const re of BOOK_NAMES) assert.doesNotMatch(p, re)
  }
})
test('กฎตอนจบ: ข้อคิด 2–3 บรรทัด ลงมือทำได้ ห้ามชื่อหนังสือ', () => {
  assert.match(BUSINESS_ENDING, /2–3 บรรทัด/)
  assert.match(BUSINESS_ENDING, /ลงมือทำได้/)
  assert.match(BUSINESS_ENDING, /ห้ามเอ่ยชื่อหนังสือหรือผู้เขียน/)
})
test('tellsAsYou ไม่นับ 5 บรรทัดท้าย (ข้อคิด 3 + ชวนคุย 2)', () => {
  const story = ['เถ้าแก่หลิวนับเหรียญอีแปะ', 'เหลือสามสิบอัน', 'ค่าเช่าต้องจ่ายพรุ่งนี้', 'เขาตัดสินใจแจกชาฟรี']
  const tail = ['ถ้าคุณขายของออนไลน์', 'ลองดูว่าลูกค้าคนไหนหายไปสามเดือน', 'แล้วทักเขาก่อนวันนี้', 'คุณเคยลองแบบนี้ไหม', 'เล่าให้ฟังหน่อยนะครับ']
  assert.equal(tellsAsYou([...story, ...tail].join('\n')), false)
})
test('autopilot ไม่สั่งเขียนใหม่เพราะมีข้อคิดแล้ว', () => {
  assert.doesNotMatch(read('pipeline/autopilot.mjs'), /endsWithLesson/)
})
```

- [ ] **Step 2: รัน `node --test scripts/test-business-script.mjs`** — ล้ม
- [ ] **Step 3: เขียน `BUSINESS_STYLE` และ `BUSINESS_ENDING`** ตามสเปกข้อ 4 · `BUSINESS_ENDING` บอกด้วยว่ามีผลเหนือกติกาบุรุษที่ 3 ใน `LANG.person` เฉพาะช่วงข้อคิด · แก้ `LANG[th|en|zh].person` ให้ยกเว้นช่วงข้อคิดปิดท้าย · `STORY_CRAFT`: แทนข้อ "ฉากเด็ดต้องอยู่ครบ" ด้วย "รายละเอียดการค้าที่เห็นภาพ: ราคา ต้นทุน กำไร จำนวนลูกค้า สินค้า ตาชั่ง ลูกคิด" และข้อ "ประโยคปิดต้องผูกกับเรื่องนี้" ให้ใช้กับข้อคิด (ข้อคิดอ้างสิ่งที่เกิดในเรื่อง) · `SELF_STYLE` ตามสเปกข้อ 4 (โหมด self) · `scriptThemeRule` เปลี่ยนคำเป็นสถานการณ์/หลักธุรกิจแกน และอนุญาตให้ข้อคิดท้ายเรื่องพูดถึงหลักนี้ตรงๆ
- [ ] **Step 4: `scriptPrompt`** — ใส่ `BUSINESS_STYLE` (ไม่ใช่ self) / `BUSINESS_ENDING` (ทุกหมวด) · บรรทัดผู้พูด: self → `SELF_PERSON`, อื่นๆ → `เล่าแบบนักเล่านิทานในร้านน้ำชา มีจังหวะ ชวนติดตาม · ${vo.person}` · ลบ `endsWithLesson` ทุกที่ · `tellsAsYou` `.slice(0, -5)`
- [ ] **Step 5: รัน `node --test scripts/test-business-script.mjs`, `node scripts/test-script-guard.mjs`, `node scripts/test-story-craft.mjs`, `node scripts/test-script-opening.mjs`, `node scripts/test-engage.mjs`, `node scripts/test-self-host.mjs`** — แก้เทสต์เดิมที่ยึด STORY_ENDING/NOVEL_STYLE ให้ตรงพฤติกรรมใหม่ — ผ่าน
- [ ] **Step 6: Commit** `feat: บทนิทานธุรกิจ ปิดด้วยข้อคิดลงมือทำได้ 2–3 บรรทัด (รวมโหมดผู้เล่าเรื่อง)`

---

### Task 7: Blueprint V7

**Files:**
- Modify: `extension/VDO Concept.txt`
- Modify: `pipeline/lib/prompts.mjs` — `BLUEPRINT_MARK = 'V7 นิทานธุรกิจจีนโบราณ'` และข้อความ error ("ไม่ใช่รุ่นนิทานธุรกิจ (V7)")
- Modify: `extension/prompts.js:7` — คอมเมนต์ `BLUEPRINT_FILE`
- Test: `scripts/test-business-script.mjs`, `scripts/test-gemini-writer.mjs`

**Interfaces:**
- Produces: Blueprint ที่หัวเรื่องมี `V7 นิทานธุรกิจจีนโบราณ` · ส่วน "2. เนื้อหาและบท" ใหม่ทั้งส่วน · กฎทองเพิ่ม กฎลิขสิทธิ์ตำรา และกฎความรับผิดชอบด้านการเงิน

- [ ] **Step 1: เขียนเทสต์ที่ต้องล้ม**

```js
test('Blueprint V7: ป้ายรุ่น หัวข้อที่ตัวตัด Gemini ใช้ ขนาด', () => {
  assert.ok(BLUEPRINT.includes(BLUEPRINT_MARK))
  assert.equal(BLUEPRINT_MARK, 'V7 นิทานธุรกิจจีนโบราณ')
  assert.ok(BLUEPRINT.includes('### OUTPUT 4 —') && BLUEPRINT.includes('## 4. สูตร Hook'))
  assert.ok(BLUEPRINT.length <= 29110, `ยาว ${BLUEPRINT.length}`)
  assert.doesNotMatch(BLUEPRINT, /สามก๊ก|ขงเบ้ง|ไซอิ๋ว|จอมยุทธ์|ซ้องกั๋ง|ปรัชญาจีน|ถอดข้อคิด/)
  for (const re of BOOK_NAMES) assert.doesNotMatch(BLUEPRINT, re)
  assert.match(BLUEPRINT, /ไม่การันตีผลตอบแทน/)
  assert.match(BLUEPRINT, /ไม่มีเลือด|ห้ามเลือด/)
})
test('prompt บททุกหมวดหลังตัดสำหรับ Gemini เว็บ ≤ 32,500 ตัวอักษร', () => {
  for (const profile of Object.values(PROFILES)) for (const language of ['th', 'en', 'zh'])
    assert.ok(trimForWebWriter(scriptPrompt(BLUEPRINT, 'ชื่อเรื่องทดสอบที่ยาวพอประมาณสำหรับวัดขนาด', { language, targetMinutes: 3, profile })).length <= 32500)
})
```

  `BLUEPRINT` อ่านจากไฟล์จริง, `BLUEPRINT_MARK` import จาก `pipeline/lib/prompts.mjs`, `trimForWebWriter` จาก `pipeline/lib/gemini_text.mjs`

- [ ] **Step 2: รัน** — ล้ม
- [ ] **Step 3: เขียน V7** ตามสเปกข้อ 5: หัวไฟล์ · ส่วน 2 ทั้งหมด (DNA, หมวด 3 หมวด + กฎหมวด 1–3, GENRE CATALOG, ANGLES, STAGE 1, STAGE 2 — STAGE 2 สั่งปิดด้วยข้อคิดตาม "ตอนจบของบท") · OUTPUT 1–2 ให้เข้ากับโครงเรื่อง+ข้อคิด · กฎทอง: เพิ่มกฎลิขสิทธิ์ตำรา (เอาแค่หลักคิด ห้ามชื่อหนังสือ/ผู้เขียน/ถ้อยคำ/ตัวอย่างในเล่ม — **โดยไม่ยกชื่อหนังสือใดๆ เป็นตัวอย่าง**) และกฎการเงิน (ไม่แนะนำหลักทรัพย์ ไม่การันตีผลตอบแทน ไม่ชวนกู้มาลงทุน) · ส่วนภาพ: เปลี่ยนตัวอย่างฉาก/พร็อพเป็นการค้า ตัวเลขบนภาพใช้ได้ · คงกฎไม่มีเลือด/ศพ · ตัดกฎเฉพาะสงคราม/วรรณกรรม
- [ ] **Step 4: เปลี่ยน `BLUEPRINT_MARK`** และ error message
- [ ] **Step 5: รัน `node --test scripts/test-business-script.mjs` และ `node scripts/test-gemini-writer.mjs`** — ผ่าน
- [ ] **Step 6: Commit** `feat: Blueprint V7 นิทานธุรกิจจีนโบราณ`

---

### Task 8: กันซ้ำ แคปชัน ตัวละคร และผลวิเคราะห์

**Files:**
- Modify: `extension/dedupe.js` — `dedupePrompt` (บรรทัด ~60–100)
- Modify: `pipeline/lib/post.mjs` — `postPrompt` (~23 และตัวเลือกสไตล์ชื่อคลิป)
- Modify: `pipeline/lib/character.mjs` — ~73 (คอมเมนต์), ~88 (ลบ), ~94 `fullBodyOf`
- Modify: `pipeline/lib/analysis.mjs` — `ABOUT`, `clipMeta`, `buildRows`, ผลที่ `runAnalysis` บันทึก, `activeInsights`, การใช้ผลที่รอยืนยัน (`pending`)
- Modify: `pipeline/lib/cloud_tts.mjs:231` — คอมเมนต์ "หมวด 1 สอนธรรม" (ชื่อคีย์ `sage` เป็นสไตล์เสียง ไม่ใช่หมวด — คงไว้)
- Test: `scripts/test-topic-guard.mjs`, `scripts/test-analysis.mjs`, `scripts/test-self-host.mjs`, เทสต์ใหม่ใน `scripts/test-business-categories.mjs`

**Interfaces:**
- Consumes: `CONCEPT` จาก Task 1
- Produces: `fullBodyOf(c, profile) = !!c?.images.length || !!profile?.figure || profile?.category === 'self'` · `activeCharacter()` ไม่ซ่อนตัวละครของผู้ใช้ตามรหัสหมวดอีก · `clipMeta()` คืน `concept` เพิ่ม · `buildRows()` ข้ามแถวที่ `concept !== CONCEPT` · ผลวิเคราะห์ที่บันทึก (active/pending) มี `concept: CONCEPT` · `activeInsights()` คืน `null` ถ้า `active.concept !== CONCEPT` · pending ที่ `concept !== CONCEPT` ใช้ไม่ได้

- [ ] **Step 1: เขียนเทสต์ที่ต้องล้ม**
  - `test-analysis.mjs`: สร้างโพสต์ 2 ตัว (โปรไฟล์ `concept: 'business'` กับไม่มี concept) → `buildRows` ได้ 1 แถว · state ที่ `active` ไม่มี `concept` → `activeInsights()` เป็น `null`
  - `test-business-categories.mjs`: `dedupePrompt([{ title: 'x' }], [])` มี "นิทานธุรกิจจีนโบราณ" และ "หลักธุรกิจเดียวกันในสถานการณ์เดียวกัน" ไม่มี `/สามก๊ก|ขงเบ้ง|ไซอิ๋ว/` · `postPrompt({ title: 't', script: 's' })` ไม่มี `/สามก๊ก|ปรัชญาจีน|จอมยุทธ์/` และไม่มี `BOOK_NAMES`
  - `test-self-host.mjs` (หรือไฟล์ที่ทดสอบ `activeCharacter`): โปรไฟล์ `{ category: 'trade' }` ไม่มี figure + ผู้ใช้เปิดตัวละครไว้ → ได้ตัวละครของผู้ใช้
- [ ] **Step 2: รัน** — ล้ม
- [ ] **Step 3: ทำให้ผ่าน** — `dedupePrompt`: บรรณาธิการ "ช่องนิทานธุรกิจจีนโบราณ" · ซ้ำ = หลักธุรกิจเดียวกันในสถานการณ์เดียวกัน หรือพล็อตเดียวกันที่แค่เปลี่ยนสินค้า/ชื่อตัวละคร · ไม่ซ้ำ = หลักเดียวกันคนละสถานการณ์ หรือสถานการณ์เดียวกันคนละหลัก · ตัวอย่าง `key` เป็นแบบธุรกิจ · `postPrompt`: ช่องการ์ตูนนิทานธุรกิจจีนโบราณ สไตล์ชื่อคลิป (คำถามที่สะท้อนปัญหาคนทำธุรกิจ / ข้อคิดที่ใช้ได้ทันที / เล่าแบบนิทาน) ห้ามชื่อหนังสือ ห้ามสัญญาว่ารวย · `ABOUT = 'คลิปสั้นแนวตั้งนิทานธุรกิจจีนโบราณ'`
- [ ] **Step 4: รัน `node scripts/test-analysis.mjs`, `node scripts/test-topic-guard.mjs`, `node scripts/test-self-host.mjs`, `node --test scripts/test-business-categories.mjs`** — ผ่าน
- [ ] **Step 5: Commit** `feat: กันซ้ำ แคปชัน ตัวละคร และผลวิเคราะห์ตามแนวธุรกิจ`

---

### Task 9: เอกสาร ตรวจทั้งระบบ และขึ้นเวอร์ชัน

**Files:**
- Modify: `PRODUCT.md` — ส่วนเนื้อหา + การตัดสินใจของผู้ใช้ 5 ข้อ (ตามหัว "สิ่งที่ผู้ใช้ตัดสินแล้ว" ในสเปก)
- Modify: `extension/sidepanel.html` (~631 `charHint`) และข้อความ UI อื่นที่ยังอ้างหมวดเก่า · `extension/sidepanel.js:1544` ป้าย "คละทั้ง 3 หมวด" คงได้
- Modify: `extension/manifest.json` — `"version": "1.1.0"`

- [ ] **Step 1: grep หาคำเก่า**

Run: `git grep -nE "สามก๊ก|ขงเบ้ง|ไซอิ๋ว|จอมยุทธ์|sanguo|NARRATIONS|WISDOM_POINTS|LIFE_AREAS|CLASSIC_WORKS|STORY_ENDING|endsWithLesson" -- extension pipeline bridge`
Expected: เหลือเฉพาะ `RETIRED_GENRES` (prompts.js), `LEGACY_CATEGORY` (clip_profile.mjs), `migrateProfile` และคอมเมนต์ประวัติที่บอกวันที่ผู้ใช้ตัดสินใจ — แก้ที่เหลือ

- [ ] **Step 2: แก้ข้อความที่เหลือ + PRODUCT.md + version**
- [ ] **Step 3: รันทุกเทสต์**

Run (Git Bash): `for f in scripts/test-*.mjs; do node "$f" >/dev/null 2>&1 || echo "FAIL $f"; done; npm run check`
Expected: ไม่มีบรรทัด `FAIL` และ `npm run check` ไม่มี error · ถ้ามีไฟล์ที่ล้ม ให้รันไฟล์เดียวกันบน commit ก่อนเริ่มงาน (`575b1ab`) ใน worktree ชั่วคราว — ล้มอยู่แล้วก่อนแก้ = รายงานไว้ ไม่ใช่งานของแผนนี้ · ล้มใหม่ = แก้

- [ ] **Step 4: อ่าน prompt จริง** — พิมพ์ `scoredTopicsPrompt` (mix) และ `scriptPrompt` ของ trade/money/mindset/self ด้วย Blueprint จริงลงไฟล์ใน scratchpad แล้วอ่าน: ไม่มีชื่อหนังสือ · มีสถานการณ์+หลักธุรกิจ · มีกติกาปิดด้วยข้อคิด · ไม่มีคำสั่งจีนเดิมค้าง
- [ ] **Step 5: Commit** `chore: PRODUCT.md แนวนิทานธุรกิจ + เวอร์ชัน 1.1.0`

หลังผู้ใช้อนุมัติการ merge: ลองผลิตจริง 1 คลิปบนเครื่องผลิต (24hrs) — ไม่อยู่ในแผนนี้ ทำตอน finishing-a-development-branch
