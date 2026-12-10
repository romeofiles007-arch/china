"""เทสต์ fix_tails — หาจุดตัดก่อน "ก้อนเสียงท้าย" (ไม่ต้องมี Whisper)

    python tts/voxcpm/test_fix_tails.py   (ต้องมี numpy + soundfile)
"""
import importlib.util
from pathlib import Path

import numpy as np

spec = importlib.util.spec_from_file_location("fix_tails", Path(__file__).with_name("fix_tails.py"))
ft = importlib.util.module_from_spec(spec)
spec.loader.exec_module(ft)

SR = 24000
tone = lambda s: (0.5 * np.sin(np.linspace(0, 2 * np.pi * 220 * s, int(SR * s)))).astype(np.float32)
quiet = lambda s: np.zeros(int(SR * s), dtype=np.float32)
passed = 0


def check(name, cond):
    global passed
    assert cond, name
    passed += 1
    print(f"  ✓ {name}")


# เคสจริง: "…บ้านเกิด" (จบ 3.34 วิ) เงียบ 0.34 แล้ว "เจน" 0.34 วิ
wav = np.concatenate([quiet(0.3), tone(3.04), quiet(0.34), tone(0.34), quiet(0.2)])
cut = ft.tail_cut(wav, SR)
check("พูดจบ เงียบ 0.34 แล้วมีก้อนสั้น 0.34 วิ → จุดตัดอยู่ท้ายคำจริง (~3.34 วิ)", cut is not None and abs(cut - 3.34) < 0.03)

check("ไม่มีช่วงเงียบก่อนคำท้าย → ไม่มีอะไรให้ตัด", ft.tail_cut(np.concatenate([tone(2.0), quiet(0.05), tone(0.4), quiet(0.2)]), SR) is None)
check("ก้อนท้ายยาว 1.5 วิ = วลีจริง ไม่ตัด", ft.tail_cut(np.concatenate([tone(1.0), quiet(0.3), tone(1.5)]), SR) is None)
check("ทั้งประโยคต่อเนื่อง → None", ft.tail_cut(np.concatenate([quiet(0.2), tone(2.5), quiet(0.3)]), SR) is None)
check("เงียบทั้งไฟล์ → None", ft.tail_cut(quiet(2.0), SR) is None)
check("lev: นับคำเกินท้าย 'เจน' = 3", ft.lev("ทิ้งบ้านเกิด", "ทิ้งบ้านเกิดเจน") == 3)
check("ตัดเครื่องหมาย/ช่องว่าง/ไม้ยมกก่อนเทียบ", ft._STRIP.sub("", "“วันนี้... ข้า ค่อยๆ”") == "วันนี้ข้าค่อย")

# เสียงไม่ใช่คำ "…ไม่มีร้านเปิด (เงียบ) เอิ๊ก" — คลิปจริง 10 ธ.ค. 2026: คำสุดท้ายจบ 4.76 วิ ก้อนท้ายเริ่ม 5.08 วิ
check("ตรงบทเท่ากัน + ไม่มีคำในก้อนท้าย → ตัด (เอิ๊ก/อ๊าก)", ft.should_trim(1, 1, "ไม่มีร้านเปิด", 4.76, 5.08))
check("ตรงบทเท่ากัน แต่ Whisper ได้ยินคำในก้อนท้าย → เก็บ", not ft.should_trim(1, 1, "ไม่มีร้านเปิด", 5.3, 5.08))
check("แบบตัดตรงบทน้อยลง (คำจริงหาย) → เก็บ แม้ไม่มีคำในก้อนท้าย", not ft.should_trim(1, 15, "ว่าเขาทำผิด", 3.9, 4.5))
check("แบบตัดตรงบทกว่า → ตัด (คำเกิน เช่น 'เสียที' ซ้ำ)", ft.should_trim(3, 0, "ทิ้งบ้านเกิด", 3.6, 3.68))
check("แบบตัดถอดเสียงว่าง → ไม่ตัด", not ft.should_trim(5, 5, "", 1.0, 2.0))
check("Whisper ไม่ได้ยินคำไหนเลย → ไม่ตัดด้วยเกณฑ์เสียงไม่ใช่คำ", not ft.should_trim(2, 2, "ก", None, 2.0))

# คำมั่วหลายก้อน: "คู่แข่งใหญ่กว่าหกเท่า (เงียบ) พี่ฝาแบร์ (เงียบ) การคาปั่น" — คำจริงจบ 1.76 วิ
wav = np.concatenate([quiet(0.08), tone(1.68), quiet(0.32), tone(0.64), quiet(0.3), tone(0.42), quiet(0.14), tone(0.12), quiet(0.2)])
cands = ft.tail_candidates(wav, SR)
check("คำมั่ว 3 ก้อน → ลองตัดได้ 3 จุด จากท้ายไปหน้า จุดสุดท้ายคือท้ายคำจริง ~1.76 วิ", len(cands) == 3 and abs(cands[-1][0] - 1.76) < 0.03 and cands[0][0] > cands[-1][0])
check("วลียาวกว่า 2 วิหลังช่องเงียบ = ไม่ลองตัดข้ามไป", ft.tail_candidates(np.concatenate([tone(1.0), quiet(0.3), tone(2.5)]), SR) == [])
tries = [(3.44, 9, "คู่แข่งใหญ่กว่าหกเท่าพี่ฝาแบร์การคา"), (2.72, 5, "คู่แข่งใหญ่กว่าหกเท่าพี่ฝาแบร์"), (1.76, 0, "คู่แข่งใหญ่กว่าหกเท่า")]
check("เลือกจุดตัดที่ตรงบทที่สุด (ตัดคำมั่วทั้งหมด)", ft.pick_cut(12, tries)[0] == 1.76)
check("ตรงบทเท่ากันหลายจุด → ตัดน้อยสุด", ft.pick_cut(5, [(3.0, 2, "ก"), (2.0, 2, "ก"), (1.0, 7, "ก")])[0] == 3.0)
check("ไม่มีจุดไหนตรงบทกว่าไม่ตัด → None", ft.pick_cut(2, [(3.0, 2, "ก"), (2.0, 6, "ก")]) is None)
check("ทุกจุดถอดเสียงว่าง → None", ft.pick_cut(5, [(1.0, 0, "")]) is None)

check("ภาษาของบท: ไทย → th", ft.lang_of("ชามละสามอีแปะ") == "th")
check("ภาษาของบท: อังกฤษ → en (ห้ามถอดบทอังกฤษเป็นไทย — เคยตัด 'bought calm when panic hit' ทิ้ง)", ft.lang_of("His cash cushion bought calm when panic hit.") == "en")
check("ตัวเลขไทยเป็นคำ: 'ตี4' = 'ตีสี่'", ft.norm("ตี4 ชามละ 3 อีแปะ") == ft.norm("ตีสี่ ชามละสามอีแปะ"))
check("ตัวเลขไทย 21 / 1500 / 2500000", (ft.th_number(21), ft.th_number(1500), ft.th_number(2500000)) == ("ยี่สิบเอ็ด", "หนึ่งพันห้าร้อย", "สองล้านห้าแสน"))
check("ตัวเลขอังกฤษเป็นคำ: '40' = 'forty', '1,500' = 'one thousand five hundred'", ft.norm("40 neighbors, 1,500 coins", "en") == ft.norm("Forty neighbors one thousand five hundred coins", "en"))

print(f"\nผ่าน {passed} ข้อ")
