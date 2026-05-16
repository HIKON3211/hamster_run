// ─── Runner Model ────────────────────────────────────────────────────────────
// แทนตัวตนของนักวิ่ง 1 คนในระบบ
// - 1 Runner = 1 LINE account (ผูกผ่าน lineUserId)
// - เฟส MVP เก็บข้อมูลเฉพาะ event ไว้ใน Runner ก่อน (registeredDistance, bibNumber)
//   ภายหลังจะย้ายไป EventRegistration เมื่อรองรับหลาย event

// ─── Distance category ที่นักวิ่งสมัคร ───────────────────────────────────────
export type RegisteredDistance = '5K' | '10K' | '21K'

// ─── Runner class ────────────────────────────────────────────────────────────
export class Runner {
  // ── Identity ──────────────────────────────────────────────────────────────
  id: string                             // PK ภายในระบบ (cuid)
  lineUserId: string                     // LINE user id — unique
  displayName: string                    // ชื่อจาก LINE profile
  pictureUrl: string | null              // รูปจาก LINE profile

  // ── Profile (optional, ให้นักวิ่งกรอกใน LIFF ทีหลังได้) ──────────────────
  realName: string | null                // ชื่อจริง
  phone: string | null                   // เบอร์โทร

  // ── Event-specific (เฟส MVP เก็บที่นี่ก่อน) ──────────────────────────────
  registeredDistance: RegisteredDistance // ระยะที่สมัคร
  bibNumber: string | null               // หมายเลข bib

  // ── Aggregate / Cache ─────────────────────────────────────────────────────
  totalPoints: number                    // คะแนนรวม (cache จาก PointTransaction ในอนาคต)

  // ── Audit ─────────────────────────────────────────────────────────────────
  createdAt: Date
  updatedAt: Date

  // ─── Constructor ──────────────────────────────────────────────────────────
  // ทำหน้าที่: สร้าง object Runner ใหม่จากข้อมูลที่ส่งเข้ามา (init)
  //
  // อธิบาย type ของ parameter:
  //   Partial<Runner>  = object ที่ field ของ Runner ทุกตัวเป็น optional
  //   & { ... }        = แต่ "บังคับ" 4 field นี้ต้องมีเสมอ (id, lineUserId, ...)
  //   รวมกัน = ผู้เรียกต้องส่ง 4 field หลักนี้แน่ๆ ที่เหลือใส่หรือไม่ใส่ก็ได้
  constructor(init: Partial<Runner> & {
    id: string
    lineUserId: string
    displayName: string
    registeredDistance: RegisteredDistance
  }) {
    // field บังคับ — กำหนดค่าจาก init ตรงๆ
    this.id = init.id
    this.lineUserId = init.lineUserId
    this.displayName = init.displayName
    this.registeredDistance = init.registeredDistance

    // field optional — ใช้ ?? (nullish coalescing)
    //   a ?? b  แปลว่า: ถ้า a เป็น null/undefined ให้ใช้ b แทน
    //   เช่น init.pictureUrl ?? null  = ถ้าไม่ส่งมาก็ให้เป็น null
    this.pictureUrl = init.pictureUrl ?? null
    this.realName   = init.realName   ?? null
    this.phone      = init.phone      ?? null
    this.bibNumber  = init.bibNumber  ?? null

    // ค่า default แบบมีความหมาย (ไม่ใช่ null)
    this.totalPoints = init.totalPoints ?? 0          // นักวิ่งใหม่ = 0 คะแนน
    this.createdAt   = init.createdAt   ?? new Date() // ถ้าไม่ส่งมา = เวลาตอนนี้
    this.updatedAt   = init.updatedAt   ?? new Date()
  }
}
