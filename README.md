# พอร์ตการลงทุน (Portfolio Investment)

เว็บแอปสำหรับบริหารพอร์ตการลงทุน รองรับสินทรัพย์ 5 ประเภท: หุ้น, กองทุน, แร่/โภคภัณฑ์, พันธบัตร, และคริปโต พร้อมราคาแบบเรียลไทม์

## เทคโนโลยี

- **Next.js 16** (App Router) + TypeScript + Tailwind CSS
- **Prisma + SQLite** (`better-sqlite3` driver adapter) สำหรับเก็บข้อมูลพอร์ตถาวร
- **SWR** สำหรับ polling ราคาแบบเรียลไทม์ (ทุก 15 วินาที)
- **Recharts** สำหรับกราฟสัดส่วนสินทรัพย์

## แหล่งข้อมูลราคา (ฟรี ไม่ต้องใช้ API key)

- **หุ้น / กองทุน (ETF) / แร่ / พันธบัตร (ETF)**: Yahoo Finance (unofficial chart & search endpoints) — ใช้สัญลักษณ์แบบ Yahoo เช่น `AAPL`, `PTT.BK`, `GC=F` (ทองคำ), `TLT`
- **คริปโต**: CoinGecko public API — ใช้ CoinGecko ID เช่น `bitcoin`, `ethereum`

เนื่องจากเป็น API สาธารณะที่ไม่ต้องใช้ key อาจมีข้อจำกัดเรื่อง rate limit หรือความล่าช้าของราคาบ้างเล็กน้อย

## เริ่มต้นใช้งาน

```bash
npm install
npx prisma migrate dev   # สร้างฐานข้อมูล SQLite ครั้งแรก (ถ้ายังไม่มี)
npm run dev
```

เปิด [http://localhost:3000](http://localhost:3000)

## โครงสร้างหลัก

- `prisma/schema.prisma` — โมเดลข้อมูล `Holding` (ประเภทสินทรัพย์, จำนวน, ต้นทุนเฉลี่ย, สกุลเงิน)
- `lib/prices.ts` — ดึงราคาจาก Yahoo Finance / CoinGecko
- `lib/portfolio.ts` — คำนวณมูลค่าปัจจุบัน, กำไร/ขาดทุน, จัดกลุ่มตามสกุลเงิน
- `app/api/holdings` — CRUD สินทรัพย์ในพอร์ต
- `app/api/prices` — proxy ราคาเรียลไทม์
- `app/api/search` — ค้นหาสัญลักษณ์สินทรัพย์ (autocomplete)

## หมายเหตุ

- มูลค่ารวมของพอร์ตจะแยกคำนวณตามสกุลเงินของแต่ละสินทรัพย์ (ไม่มีการแปลงอัตราแลกเปลี่ยนอัตโนมัติ) เพื่อความถูกต้อง
- สำหรับพันธบัตร แนะนำให้ใช้สัญลักษณ์ ETF พันธบัตร (เช่น `TLT`, `IEF`) เนื่องจากไม่มี API ฟรีสำหรับราคาพันธบัตรรายตัวโดยตรง
