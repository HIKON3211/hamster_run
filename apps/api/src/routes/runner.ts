import type { FastifyInstance } from 'fastify'
import { prisma } from '@hamster-run/db'
import { verifyLineToken } from '../middlewares/auth.js'

// ─── Runner Routes ────────────────────────────────────────────────────────────
// LIFF เรียกเพื่อดู/แก้ไขโปรไฟล์นักวิ่ง
export async function runnerRoute(app: FastifyInstance) {

  // GET /api/runners/me — ดูโปรไฟล์ตัวเอง (ต้อง auth)
  app.get('/me', { preHandler: verifyLineToken }, async (request, reply) => {
    const runner = (request as any).runner
    return reply.send({ success: true, data: runner })
  })

  // GET /api/runners/me/checkpoints — ดูประวัติ checkpoint ของตัวเอง
  app.get('/me/checkpoints', { preHandler: verifyLineToken }, async (request, reply) => {
    const runner = (request as any).runner

    const logs = await prisma.checkpointLog.findMany({
      where: { runnerId: runner.id },
      include: { checkpoint: true },
      orderBy: { scannedAt: 'asc' },
    })

    return reply.send({ success: true, data: logs })
  })

  // PATCH /api/runners/me — แก้ไขระยะวิ่งที่สมัคร
  app.patch('/me', { preHandler: verifyLineToken }, async (request, reply) => {
    const runner = (request as any).runner
    const { registeredDistance } = request.body as { registeredDistance: string }

    const updated = await prisma.runner.update({
      where: { id: runner.id },
      data: { registeredDistance },
    })

    return reply.send({ success: true, data: updated })
  })
}
