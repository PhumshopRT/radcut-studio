---
name: radtech-clip-editor
description: Fixed production skill for editing Radiologic Technology positioning videos with tactile warm-paper editorial motion graphics, zero AI slop, and study-material synchronization.
---

# RadTech Clip Editor Skill (สกิลตัดต่อคลิปรังสีเทคนิคตายตัว)

## 1. Core Mandate (ภารกิจหลัก)
เปลี่ยนคลิปดิบอาจารย์สอนจัดท่ารังสีเทคนิค (ความยาวไม่เกิน 20 นาที) + ไฟล์ประกอบการเรียน (PDF สไลด์, รูปจัดท่า, ภาพรังสีอ้างอิง) ให้เป็นคลิปทบทวนที่กระชับ ชัดเจน ดูง่าย และมีโมชั่นกราฟิกแบบ **Tactile Craft Paper Editorial** โดยยึดข้อมูลวิชาการจากไฟล์เรียนและเสียงอาจารย์เป็นหลัก 100% (ห้ามแต่งค่าเทคนิคขึ้นมาเอง)

## 2. Clip Trimming & Pacing Rules (กฎการตัดต่อ)
1. **Keep Only Positioning & Technical Teaching:** คงไว้เฉพาะช่วงที่อาจารย์อธิบาย:
   - ชื่อท่า / แนวฉาย (Projection Name) และโครงสร้างกายวิภาคที่ประเมิน
   - การจัดท่าผู้ป่วย / การวางอวัยวะบนแผ่นรับภาพ (IR) / การ Collimation
   - จุดตกของลำแสงกลาง (Central Ray, CR) และมุมเอียงหลอด
   - ค่าเทคนิค (`kVp`, `mAs`, `SID`, `IR Size`, `Grid`, `Respiration`) และข้อควรระวังตอนสอบปฏิบัติ
2. **Cut Ruthlessly:** ตัดช่วงต่อไปนี้ออกเป็น `keep: false`:
   - ช่วงเงียบเกิน 1.2 วินาที (คง padding หน้า-หลังประโยคไว้ ~0.25 วินาทีเพื่อไม่ให้เสียงห้วน)
   - ช่วงเดินเตรียมหุ่น/เตรียมแผ่นรับภาพโดยไม่อธิบาย
   - ช่วงพูดนอกเรื่อง เช็กชื่อ คุยเรื่องเวลาสอบ หรือพูดซ้ำคำเดิมโดยไม่มีข้อมูลใหม่
3. **Intro & End Cheat Sheet:**
   - **Title Intro (2.0s):** เปิดด้วยการ์ดกระดาษครีมบนโต๊ะไม้วอลนัท บอกหมวดอวัยวะ (`UPPER EXTREMITY`, `CHEST`, `SPINE` ฯลฯ) และชื่อท่า
   - **End Cheat Sheet (3.0s):** ปิดท้ายด้วยการ์ดสรุป 1 หน้าจอที่มีค่าเทคนิคครบ + รูปอ้างอิง + เช็กลิสต์สำหรับกด Pause แคปอ่านก่อนสอบ

## 3. Seven Fixed Motion Blocks (บล็อกโมชั่นตายตัว)
1. **TitleCardIntro:** พื้นหลัง `#2E241C -> #17120E`, การ์ด `#F5F0E6` เอียงเล็กน้อย, แท็กหมวดหมู่ `#F3D772` พุ่งเข้าด้วย `springOut`, ตัวหนังสือเปิดผ่าน Mask ด้วย `expoOut`
2. **StickyProjectionTag:** แท็กกระดาษสีเหลือง (`#F3D772`) มุมซ้ายบน พร้อมหมุดสีแดง `#C94A38` แสดงชื่อท่าตลอดคลิป เพื่อให้เห็นชัดแม้พื้นหลังคลิปเป็นโต๊ะขาวสว่าง
3. **ReferencePolaroidCard:** กรอบโพลาลอยด์กระดาษครีม (`8px` border, เอียง `+2deg`, เงา `rgba(18,13,9,0.34)`) แสดงหน้าสไลด์จาก PDF หรือรูป X-ray พร้อมแท็ก `CR TARGET` (`#C94A38`) และเป้าวงกลมชี้พิกัด `(pinX, pinY)` บนภาพ
4. **TechSpecCard:** การ์ดมีเส้นบรรทัด (`#F5F0E6`) แสดงค่า `kVp / mAs / SID / CR / IR / Grid / Respiration` ด้วยตัวเลข `tabular-nums`
5. **KeyPointStamp:** ตราประทับเอียงเล็กน้อย สีเขียวเซจ (`#C5DFB4`) สำหรับจุดเช็กการจัดท่า หรือสีแดงอิฐ (`#C94A38`) สำหรับข้อห้าม/จุดที่พลาดบ่อย
6. **EditorialSubtitles:** แถบกระดาษเข้ม `rgba(28, 23, 19, 0.92)` ที่โซนปลอดภัยด้านล่าง ข้อความสั้นกระชับ (<= 2 บรรทัดต่อคิว) ไฮไลต์คีย์เวิร์ดทางรังสีเทคนิคเป็นสีเหลือง `#F3D772` อัตโนมัติ
7. **EndCheatSheet:** สรุปค่าทุกช่อง + รูปอ้างอิง + รายการเช็กท่า 3-4 ข้อ

## 4. Visual & Typography Discipline (กฎห้าม AI Slop)
- **Color Cap:** ใช้เฉพาะชุดสี Warm Craft Paper (`#F5F0E6`, `#F3D772`, `#C94A38`, `#C5DFB4`, `#1C1713`) ห้ามใช้พื้นหลังไล่สีม่วง-ฟ้าเรืองแสง หรือ Glow รอบการ์ด
- **Easing:** ใช้ `springOut` และ `expoOut` พร้อมจังหวะ Stagger (การ์ด 0ms -> แท็ก +110ms -> ข้อความ +180ms) ห้าม Fade-in ทื่อๆ แบบ PowerPoint
- **Typography:** ใช้ฟอนต์ไทยที่ออกแบบมาเพื่อหน้าจอและงานบรรณาธิการ (`Anuphan`, `IBM Plex Sans Thai`, `Prompt`, `Mitr`) คู่กับ Monospace ตัวเลข (`IBM Plex Mono`, `Space Mono`) หรือฟอนต์ที่ผู้ใช้โหลดเพิ่มเอง (`.ttf/.otf/.woff2` / Google Fonts)
- **Safe Placement:** ในแนวตั้ง `9:16` ต้องไม่บังโซนกลางจอ (0.35 - 0.68 ของความสูง) ซึ่งเป็นตำแหน่งมืออาจารย์และแผ่นรับภาพ IR
