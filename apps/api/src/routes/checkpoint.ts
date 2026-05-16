import type { FastifyInstance } from 'fastify'
import { prisma } from '@hamster-run/db'
import { pushFlexMessage } from '@hamster-run/line-client'
import { verifyLineToken } from '../middlewares/auth.js'
import type { CheckpointScanRequest } from '@hamster-run/types'

// ─── ค่าคงที่: คะแนนต่อ 1 checkpoint ──────────────────────────────────────────
// ดึงออกมาเป็นตัวแปร เพื่อแก้ที่เดียวมีผลทั้งระบบ
const POINTS_PER_CHECKPOINT = 100

// ─── Checkpoint Routes ────────────────────────────────────────────────────────
export async function checkpointRoute(app: FastifyInstance) {

  // ─── POST /api/checkpoints/scan ─────────────────────────────────────────────
  // นักวิ่งสแกน QR แล้ว LIFF ยิงมา endpoint นี้
  // flow: ตรวจ checkpoint → กันสแกนซ้ำ → บวกคะแนน → push LINE
  app.post('/scan', { preHandler: verifyLineToken }, async (request, reply) => {
    const runner = (request as any).runner

    // ดึง body จาก client + cast เป็น type ที่กำหนดใน packages/types
    const { checkpointId, eventId } = request.body as CheckpointScanRequest

    // 1) เช็คว่า checkpoint นี้มีจริงใน DB ไหม
    const checkpoint = await prisma.checkpoint.findUnique({
      where: { id: checkpointId },
    })
    if (!checkpoint) {
      return reply.status(404).send({ success: false, error: 'Checkpoint not found' })
    }

    // 2) สร้าง log การสแกน
    //    DB มี unique(runnerId, checkpointId) → ถ้าสแกนซ้ำ create จะ throw error
    //    try/catch จับ error นั้น แล้วตอบ 409 (Conflict) แทน
    try {
      await prisma.checkpointLog.create({
        data: { runnerId: runner.id, checkpointId, eventId },
      })
    } catch {
      return reply.status(409).send({ success: false, error: 'Already scanned this checkpoint' })
    }

    // 3) บวกคะแนนให้ runner
    //    increment: { ... } = Prisma syntax สำหรับ "บวกค่าเดิม" (atomic, ไม่ race condition)
    const updated = await prisma.runner.update({
      where: { id: runner.id },
      data: { totalPoints: { increment: POINTS_PER_CHECKPOINT } },
    })

    // 4) ส่ง flex message กลับ LINE chat ของ user
    //    pushFlexMessage(toUserId, altText, flexJson)
    await pushFlexMessage(runner.lineUserId, `ผ่าน ${checkpoint.name} แล้ว!`, {
      type: 'bubble',
      body: {
        type: 'box',
        layout: 'vertical',
        contents: [
          { type: 'text', text: '✅ ผ่านจุดเช็คพอยต์แล้ว!', weight: 'bold', size: 'lg' },
          { type: 'text', text: checkpoint.name, color: '#666666' },
          { type: 'text', text: `+${POINTS_PER_CHECKPOINT} คะแนน`, color: '#00C851', weight: 'bold' },
          { type: 'text', text: `คะแนนรวม: ${updated.totalPoints}`, color: '#333333' },
        ],
      },
    })

    // 5) ตอบกลับ LIFF ให้เอาไปแสดงผล
    return reply.send({
      success: true,
      data: {
        message: `ผ่าน ${checkpoint.name} แล้ว!`,
        checkpoint,
        points: POINTS_PER_CHECKPOINT,
        totalPoints: updated.totalPoints,
        scannedAt: new Date(),
      },
    })
  })

  // ─── GET /api/checkpoints/event/:eventId ────────────────────────────────────
  // ดู checkpoint ทั้งหมดของงาน (ไม่ต้อง auth — เป็น public data)
  app.get('/event/:eventId', async (request, reply) => {
    // :eventId ใน path → ดึงผ่าน request.params
    const { eventId } = request.params as { eventId: string }

    // findMany = SELECT หลาย row + orderBy = ORDER BY
    const checkpoints = await prisma.checkpoint.findMany({
      where: { eventId },
      orderBy: { order: 'asc' },
    })

    return reply.send({ success: true, data: checkpoints })
  })
}
