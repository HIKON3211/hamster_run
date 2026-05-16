import type { FastifyInstance } from 'fastify'
import { prisma } from '@hamster-run/db'
import { verifyLineToken } from '../middlewares/auth.js'

// ─── Runner Routes ────────────────────────────────────────────────────────────
// รวม endpoint ทุกอย่างที่เกี่ยวกับ "นักวิ่ง" (เรียกจาก LIFF)
//
// Fastify pattern:
//   export ฟังก์ชันที่รับ app (FastifyInstance) เข้ามา
//   แล้วในนั้นค่อย register endpoint ย่อย (app.get, app.post, ...)
//   index.ts จะ register ฟังก์ชันนี้พร้อม prefix '/api/runners'
export async function runnerRoute(app: FastifyInstance) {

  // ─── GET /api/runners/me ────────────────────────────────────────────────────
  // ดูโปรไฟล์ของตัวเอง
  // preHandler: verifyLineToken = รัน middleware เช็ค auth ก่อนถึงจะเข้า handler
  app.get('/me', { preHandler: verifyLineToken }, async (request, reply) => {
    // ดึง runner ที่ middleware แนบไว้ใน request
    const runner = (request as any).runner
    return reply.send({ success: true, data: runner })
  })

  // ─── GET /api/runners/me/checkpoints ────────────────────────────────────────
  // ดูประวัติการสแกน checkpoint ของตัวเอง
  app.get('/me/checkpoints', { preHandler: verifyLineToken }, async (request, reply) => {
    const runner = (request as any).runner

    // หา CheckpointLog ทั้งหมดของ runner คนนี้
    // include: { checkpoint: true } = JOIN ดึงข้อมูล checkpoint มาด้วย
    // orderBy: เรียงจากเก่าไปใหม่
    const logs = await prisma.checkpointLog.findMany({
      where: { runnerId: runner.id },
      include: { checkpoint: true },
      orderBy: { scannedAt: 'asc' },
    })

    return reply.send({ success: true, data: logs })
  })

  // ─── PATCH /api/runners/me ──────────────────────────────────────────────────
  // แก้ไขข้อมูลโปรไฟล์ของตัวเอง (ตอนนี้รองรับแค่ระยะที่สมัคร)
  // PATCH = แก้บางส่วน (ต่างจาก PUT ที่แก้ทั้ง object)
  app.patch('/me', { preHandler: verifyLineToken }, async (request, reply) => {
    const runner = (request as any).runner

    // ดึง body ที่ client ส่งมา + cast เป็น type ที่ต้องการ
    const { registeredDistance } = request.body as { registeredDistance: string }

    // update DB → คืน row ใหม่หลังแก้
    const updated = await prisma.runner.update({
      where: { id: runner.id },
      data: { registeredDistance },
    })

    return reply.send({ success: true, data: updated })
  })
}
