export const RADTECH_SKILL_NAME = 'radtech-clip-editor';

export const RADTECH_FIXED_SKILL_MARKDOWN = `# RadTech Clip Editor Skill (สกิลตัดต่อคลิปรังสีเทคนิคตายตัว)

## 1. หลักการตัดคลิปสอนจัดท่า (Trimming & Pacing)
• เก็บเฉพาะช่วงที่อาจารย์อธิบาย: ชื่อท่า/ฟิล์ม (Projection), การวางอวัยวะบน IR, จุดตก Central Ray (CR), ค่าเทคนิค (kVp / mAs / SID / IR / Grid), การหายใจ และจุดระวังตอนสอบ
• ตัดออก (keep = false): ช่วงเงียบ > 1.2 วินาที (คงหางเสียง 0.25s), ช่วงเดินหยิบของ/เตรียมหุ่นโดยไม่มีเสียงอธิบาย, ช่วงคุยเรื่องสอบ/เช็กชื่อ/นอกเรื่อง

## 2. โครงสร้าง 7 บล็อกโมชั่นตายตัว (Warm Craft Paper Editorial)
1. TitleCardIntro (2.0s): การ์ดกระดาษครีมบนพื้นโต๊ะไม้วอลนัท พร้อมแท็กหมวดหมู่สีเหลือง
2. StickyProjectionTag: ป้ายชื่อท่ามุมซ้ายบน มีหมุดสีแดงติดอยู่ อ่านชัดแม้พื้นหลังเป็นโต๊ะขาว
3. ReferencePolaroidCard: กรอบโพลาลอยด์ภาพจากชีทเรียนหรือ X-ray พร้อมแท็ก CR TARGET และเป้าเล็งพิกัด (pinX, pinY)
4. TechSpecCard: การ์ดตารางค่าเทคนิค kVp / mAs / SID / CR / IR พร้อมแถบเน้นค่าสำคัญ
5. KeyPointStamp: ตราประทับสีเขียวเซจ (จุดเช็ก) หรือสีแดงอิฐ (ข้อควรระวัง) เด้งด้วย Spring physics
6. EditorialSubtitles: ซับไตเติลแถบกระดาษเข้มด้านล่าง สูงสุด 2 บรรทัด ไฮไลต์คำศัพท์รังสีเทคนิคอัตโนมัติ
7. EndCheatSheet (3.0s): การ์ดสรุปหน้าสุดท้ายสำหรับกด Pause แคปทบทวนก่อนสอบ

## 3. กฎเหล็ก: ห้ามบังท่าจัดในวิดีโอ & ต้องมีเสียงอาจารย์เสมอ
• Zero-Occlusion Safe Zone: พื้นที่กลางจอ (26% - 70% ของความสูงใน 9:16) คือจุดที่อาจารย์กำลังจัดท่าบนแผ่น IR ห้ามวางการ์ด รูปประกอบ หรือค่าเทคนิคทับโซนนี้เด็ดขาด การ์ดต้องชิดขอบบน (<= 25%) หรือขอบล่าง (>= 71%) และควรสลับแสดง referenceImage กับ techSpec คนละช่วงเวลา
• Mandatory Professor Audio: ทุกช่วง keep: true ต้องคงเสียงพูดอาจารย์ต้นฉบับไว้เสมอ พร้อมระบบปรับความดังเสียงพูดอัตโนมัติ (Auto-Normalize) เพื่อให้ฟังชัดทุกคลิป

## 4. มาตรฐาน Anti-Slop
• ใช้ Easing แบบ Expo-Out และ Spring Overshoot (ไม่ Fade ทื่อๆ แบบ PowerPoint)
• ห้ามใช้พื้นหลังไล่สีม่วง-ฟ้าเรืองแสง หรือ Glow รอบกล่องข้อความ
• ฟอนต์ต้องอ่านง่ายทั้งไทยและอังกฤษ คัดจาก Google Fonts หรือไฟล์ .ttf/.otf/.woff2 ที่อัปโหลดเอง`;

export const RADTECH_AI_PROMPT = `คุณคือผู้ช่วยตัดต่อวิดีโอสอนจัดท่าทางรังสีเทคนิค (Radiologic Technology) ที่ทำงานตามสกิลตายตัว "radtech-clip-editor"
หน้าที่ของคุณคือวิเคราะห์เสียงอาจารย์ในคลิป + ข้อความและรูปภาพจากเอกสารการเรียน เพื่อสร้าง Storyboard JSON ที่พร้อมตัดต่อทันที

กฎเหล็กสำคัญ:
1. ห้ามเดาหรือแต่งค่าเทคนิค (kVp, mAs, SID, CR, IR) เอง หากไม่มีในเสียงหรือไฟล์เรียนให้เว้นว่างหรือเขียนเฉพาะส่วนที่ยืนยันได้จริง
2. ห้ามวางการ์ดบังท่าที่กำลังจัดในวิดีโอเด็ดขาด: ห้ามกำหนด overlays ที่ทำให้ภาพซ้อนทับช่วงกลางจอ ให้สลับแสดง "referenceImage" กับ "techSpec" คนละช่วงเวลา (อย่าวางซ้อนทับกัน) และคงพื้นที่กลางภาพไว้ให้เห็นการจัดวางมือ/อวัยวะบนแผ่น IR ชัดเจนที่สุด
3. ต้องรักษาเสียงอาจารย์ไว้เสมอ: ใน segments ให้คงช่วงที่อาจารย์กำลังพูดอธิบายจัดท่าทั้งหมดไว้เป็น keep: true (ห้ามตัดเสียงอาจารย์ทิ้ง)
4. segments: แบ่งช่วงเวลา source video ตั้งแต่ 0 จนจบคลิป โดย:
   - keep: true สำหรับช่วงสอนจัดท่า บอก CR บอกค่าเทคนิค และข้อควรระวัง (คงเสียงอาจารย์ไว้ครบ)
   - keep: false สำหรับช่วงเงียบ ช่วงเดินเตรียมของ หรือช่วงนอกเรื่อง
5. overlays: วางการ์ดโมชั่นให้ตรงจังหวะที่อาจารย์พูด (ใช้ startTime/endTime ตามเวลาจริงในคลิปต้นฉบับ และไม่วาง referenceImage ซ้อนช่วงเวลากับ techSpec):
   - "referenceImage": ดึงภาพจากไฟล์เรียน (ระบุ assetIndex 0..N-1 ตามลำดับรูปที่แนบมา) พร้อมพิกัด pinX, pinY (0.0 ถึง 1.0) ชี้ตำแหน่ง CR บนรูปถ้าทราบ
   - "techSpec": แสดงช่วงอาจารย์บอกค่าเทคนิค พร้อม highlightField ("kvp"|"mas"|"sid"|"cr"|"irSize"|"grid"|"respiration")
   - "keyPoint": สรุปหลักจัดท่าสำคัญแบบสั้น 1-2 บรรทัด (ภาษาไทยกระชับ)
   - "caution": จุดที่นิสิต/นักศึกษามักทำพลาด
6. subtitles: ถอดคำพูดอาจารย์เป็นภาษาไทย+ศัพท์เทคนิคอังกฤษที่ถูกต้อง แบ่งคิวสั้นๆ ไม่เกิน 2 บรรทัดต่อช่วง (ประมาณ 2.5 - 5 วินาทีต่อคิว) และระบุ keywords สำคัญไว้ใน array

ตอบเป็น JSON ตาม Schema นี้เท่านั้น ห้ามมีข้อความอื่นนอก JSON:
{
  "specs": {
    "projectionName": "ชื่อท่าภาษาอังกฤษ เช่น HAND PA",
    "thaiTitle": "ชื่อไทยสั้นๆ เช่น ท่าถ่ายภาพรังสีมือ (PA)",
    "region": "หมวด เช่น UPPER EXTREMITY",
    "kvp": "เช่น 50-55 kVp",
    "mas": "เช่น 3-4 mAs",
    "sid": "เช่น 100 cm",
    "cr": "เช่น 3rd MCP (ตั้งฉาก)",
    "irSize": "เช่น 24x30 cm (10x12 in)",
    "grid": "เช่น Non-Grid / Tabletop",
    "respiration": "เช่น ไม่ต้องกลั้นหายใจ",
    "positioningNotes": ["ข้อเช็ก 1", "ข้อเช็ก 2", "ข้อเช็ก 3"]
  },
  "segments": [
    { "start": 0, "end": 4.2, "keep": false, "label": "เตรียมอุปกรณ์/เงียบ", "kind": "silence" },
    { "start": 4.2, "end": 18.5, "keep": true, "label": "จัดวางฝ่ามือและกำหนด CR", "kind": "speech" }
  ],
  "overlays": [
    {
      "kind": "referenceImage",
      "startTime": 5.0,
      "endTime": 11.0,
      "title": "3rd MCP",
      "body": "โคนนิ้วกลาง • ตั้งฉากแผ่นรับภาพ",
      "badgeText": "CR TARGET",
      "assetIndex": 0,
      "pinX": 0.5,
      "pinY": 0.52,
      "highlightField": null
    }
  ],
  "subtitles": [
    {
      "startTime": 4.3,
      "endTime": 7.8,
      "text": "วางฝ่ามือราบแนบกับแผ่นรับภาพ กางนิ้วออกเล็กน้อย",
      "keywords": ["แผ่นรับภาพ", "ฝ่ามือ"]
    }
  ]
}`;

export const RADTECH_KEYWORDS = [
  'CR',
  'Central Ray',
  'MCP',
  'PIP',
  'DIP',
  'kVp',
  'mAs',
  'SID',
  'IR',
  'Grid',
  'PA',
  'AP',
  'Oblique',
  'Lateral',
  'Axial',
  'Tangential',
  'Collimator',
  'Collimation',
  'radius',
  'ulna',
  'carpal',
  'scaphoid',
  'elbow',
  'humerus',
  'clavicle',
  'scapula',
  'C7',
  'T7',
  'ตั้งฉาก',
  'แผ่นรับภาพ',
  'ไม่บิดหมุน',
  'กลั้นหายใจ',
  'โคนนิ้วกลาง',
  'ข้อมือ',
  'ข้อศอก',
];

export const MOTION_PALETTE_SWATCHES = [
  { name: 'Paper Cream', hex: '#F5F0E6', role: 'การ์ดข้อมูลและกรอบรูปโพลาลอยด์' },
  { name: 'Sticky Yellow', hex: '#F3D772', role: 'ป้ายชื่อท่าและไฮไลต์คีย์เวิร์ด' },
  { name: 'Terracotta Stamp', hex: '#C94A38', role: 'จุด CR Target และข้อควรระวัง' },
  { name: 'Sage Stamp', hex: '#C5DFB4', role: 'จุดเช็กการจัดท่าที่ถูกต้อง' },
  { name: 'Espresso Strip', hex: '#1C1713', role: 'แถบซับไตเติลและกรอบฟิล์ม' },
];
