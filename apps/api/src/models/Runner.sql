-- ─── TABLE: runners ─────────────────────────────────────────────────────────
-- ตารางนักวิ่ง 1 row = 1 LINE account
-- match กับ class Runner ใน apps/api/src/models/Runner.ts
--
-- คำศัพท์ที่ควรรู้:
--   CREATE TABLE IF NOT EXISTS = สร้างตารางเฉพาะเมื่อยังไม่มี (run ซ้ำได้ไม่ error)
--   PRIMARY KEY    = ค่าที่ใช้ระบุ row ไม่ซ้ำกัน (PK)
--   NOT NULL       = ห้ามเป็นค่าว่าง (ต้องมีค่าเสมอ)
--   UNIQUE         = ค่าในคอลัมน์นี้ห้ามซ้ำกัน (แต่ไม่ใช่ PK)
--   DEFAULT        = ค่าอัตโนมัติที่ DB จะใส่ให้ ถ้าไม่ได้ระบุ
--   CHECK (...)    = เงื่อนไขที่ DB จะตรวจทุกครั้งที่ INSERT/UPDATE
--   TEXT           = string ความยาวไม่จำกัด
--   INTEGER        = ตัวเลขจำนวนเต็ม
--   TIMESTAMPTZ    = วันเวลาพร้อม timezone

CREATE TABLE IF NOT EXISTS runners (
  -- Identity (ข้อมูลตัวตนหลัก)
  id                  TEXT PRIMARY KEY,                          -- PK ที่สร้างจากฝั่ง app (cuid)
  line_user_id        TEXT NOT NULL UNIQUE,                      -- LINE user id (ห้ามซ้ำ)
  display_name        TEXT NOT NULL,                             -- ชื่อจาก LINE
  picture_url         TEXT,                                      -- รูปจาก LINE (อาจไม่มี)

  -- Profile (optional, ให้กรอกใน LIFF ทีหลัง)
  real_name           TEXT,                                      -- ชื่อจริง (ยังไม่กรอกก็ได้)
  phone               TEXT,                                      -- เบอร์โทร (ยังไม่กรอกก็ได้)

  -- Event-specific (เฟส MVP เก็บที่นี่ก่อน)
  registered_distance TEXT NOT NULL                              -- ระยะที่สมัคร
                      CHECK (registered_distance IN ('5K', '10K', '21K')),  -- จำกัดให้เป็นได้แค่ 3 ค่านี้
  bib_number          TEXT UNIQUE,                               -- หมายเลข bib (ถ้ามี ต้องไม่ซ้ำ)

  -- Aggregate cache
  total_points        INTEGER NOT NULL DEFAULT 0,                -- คะแนนรวม (เริ่มต้น 0)

  -- Audit (ข้อมูลเวลา)
  created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),        -- เวลาที่สร้าง row นี้
  updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()         -- เวลาที่แก้ไข row ล่าสุด (trigger อัปเดตให้)
);

-- ─── Indexes ────────────────────────────────────────────────────────────────
-- Index = โครงสร้างเสริมที่ช่วยให้ DB ค้นหาข้อมูลเร็วขึ้น (เหมือนสารบัญหนังสือ)
-- ถ้าไม่มี index → DB ต้อง scan ทุก row (ช้ามากเมื่อข้อมูลเยอะ)
-- IF NOT EXISTS = ถ้ามี index นี้อยู่แล้วไม่ต้องสร้างซ้ำ

-- ใช้สำหรับ: หา runner จาก LINE user id (ใช้ทุกครั้งที่ user เปิด LIFF)
CREATE INDEX IF NOT EXISTS idx_runners_line_user_id ON runners (line_user_id);

-- ─── Trigger function: set_updated_at ──────────────────────────────────────
-- ทำหน้าที่: อัปเดต column updated_at เป็นเวลาปัจจุบันโดยอัตโนมัติ
-- ทำงานเมื่อ: ถูกเรียกจาก trigger ก่อนที่ row จะถูก UPDATE
-- ใช้ภาษา PL/pgSQL (ภาษา procedural ของ Postgres)
--
-- คำศัพท์ที่ควรรู้:
--   NEW    = ตัวแปร built-in ของ trigger หมายถึง row "หลังแก้ไข"
--   $$ $$  = วิธีเขียน string หลายบรรทัดใน Postgres (แทน '...')
--   RETURNS TRIGGER = บอกว่า function นี้ใช้กับ trigger เท่านั้น
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();  -- เซ็ตเวลาปัจจุบันให้ row ที่กำลังจะ update
  RETURN NEW;              -- ส่ง row ที่แก้แล้วกลับเพื่อบันทึกลง DB
END;
$$ LANGUAGE plpgsql;

-- ─── Trigger: เรียก set_updated_at() ทุกครั้งก่อน UPDATE row ใน runners ─────
-- ลบ trigger เก่าทิ้งก่อน (ถ้ามี) เพื่อให้ run script ซ้ำได้ไม่ error
DROP TRIGGER IF EXISTS trg_runners_updated_at ON runners;

-- สร้าง trigger ใหม่ — ทุกครั้งที่มีการ UPDATE row ใน runners
--   BEFORE UPDATE = ทำงาน "ก่อน" Postgres บันทึกการ update จริง
--   FOR EACH ROW  = ทำงาน 1 ครั้งต่อ 1 row ที่ถูกแก้
--   EXECUTE FUNCTION set_updated_at() = เรียก function ด้านบน
CREATE TRIGGER trg_runners_updated_at
BEFORE UPDATE ON runners
FOR EACH ROW EXECUTE FUNCTION set_updated_at();
