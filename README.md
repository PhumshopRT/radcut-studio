# RadCut Studio

เว็บตัดต่อคลิปสอนจัดท่ารังสีเทคนิค (ความยาวไม่เกิน 20 นาที) พร้อมโมชั่นกราฟิกสไตล์ **Warm Tactile Craft Paper** ที่รันและเรนเดอร์ `.mp4` จบในเบราว์เซอร์ (รองรับทั้งบน iPad Safari และคอมพิวเตอร์)

## ใช้งานออนไลน์ทันที (GitHub Pages)
- **Live Web App:** `https://phumshoprt.github.io/radcut-studio/`
- บน iPad เปิดลิงก์ด้านบนใน Safari แล้วกดปุ่ม Share -> **Add to Home Screen** เพื่อใช้งานเต็มจอเหมือนแอป

## ความสามารถหลัก
- **ตัดช่วงเงียบอัตโนมัติฟรีในเครื่อง:** วิเคราะห์คลื่นเสียงจากคลิป `.MOV` / `.MP4` ด้วย Web Audio API เพื่อแยกช่วงพูดสอนกับช่วงเงียบเดินเตรียมอุปกรณ์
- **วิเคราะห์ด้วย Gemini AI ตามสกิวตายตัว (`skills/radtech-clip-editor/SKILL.md`):** บีบอัดเสียงพูด + อ่านสไลด์ PDF (รองรับตำราสูงสุด 80 หน้า) และภาพประกอบเพื่อสร้าง Storyboard JSON (ช่วงตัด, การ์ดค่าเทคนิค `kVp / mAs / SID / CR`, ซับไตเติล)
- **7 บล็อกโมชั่นกราฟิก (ไม่เป็น AI Slop):**
  1. `TitleCardIntro` (การ์ดกระดาษครีมบนโต๊ะไม้วอลนัท + Spring physics)
  2. `StickyProjectionTag` (ป้ายชื่อท่ามุมซ้ายบน อ่านชัดบนพื้นหลังโต๊ะสว่าง)
  3. `ReferencePolaroidCard` (กรอบภาพจากชีทเรียนหรือ X-ray พร้อมเป้าเล็ง `CR TARGET` ที่จิ้มกำหนดพิกัดได้)
  4. `TechSpecCard` (การ์ดค่าเทคนิคแบบมีแถบไฮไลต์)
  5. `KeyPointStamp` (ตราประทับจุดเช็กและข้อควรระวัง)
  6. `EditorialSubtitles` (ซับไตเติลแถบเข้ม + ไฮไลต์คำศัพท์รังสีเทคนิคอัตโนมัติ)
  7. `EndCheatSheet` (การ์ดสรุปท้ายคลิปสำหรับแคปทบทวนก่อนสอบ)
- **ระบบฟอนต์อิสระ:** เลือกคู่ฟอนต์ไทย/อังกฤษที่คัดไว้, พิมพ์โหลดจาก Google Fonts ได้ทันที หรืออัปโหลดไฟล์ `.ttf / .otf / .woff2` ของตัวเองเพื่อเรนเดอร์ลงวิดีโอ
- **เรนเดอร์ .MP4 บนเครื่อง (iPad & Desktop):** ใช้ WebCodecs + `mp4-muxer` (มี MediaRecorder fallback ให้อัตโนมัติ)

## วิธีรันในเครื่อง
```bash
npm install
npm run dev
```

## อัปเดตเว็บขึ้น GitHub Pages
เมื่อ Push เข้า branch `main` ระบบ GitHub Actions (`.github/workflows/deploy-pages.yml`) จะ Build และ Deploy ขึ้น GitHub Pages ให้อัตโนมัติ
