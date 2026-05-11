import type { FastifyInstance } from 'fastify'
import { prisma } from '@hamster-run/db'
import { pushFlexMessage } from '@hamster-run/line-client'
import { verifyLineToken } from '../middlewares/auth.js'
import type { CheckpointScanRequest } from '@hamster-run/types'

// ─── Points per checkpoint ────────────────────────────────────────────────────
const POINTS_PER_CHECKPOINT = 100

// ─── Checkpoint Routes ────────────────────────────────────────────────────────
export async function checkpointRoute(app: FastifyInstance) {

  // POST /api/checkpoints/scan — นักวิ่งสแกน QR แล้ว LIFF ส่งมาที่นี่
  app.post('/scan', { preHandler: verifyLineToken }, async (request, reply) => {
    const runner = (request as any).runner
    const { checkpointId, eventId } = request.body as CheckpointScanRequest

    // ตรวจว่า checkpoint นี้มีจริงไหม
    const checkpoint = await prisma.checkpoint.findUnique({
      where: { id: checkpointId },
    })
    if (!checkpoint) {
      return reply.status(404).send({ success: false, error: 'Checkpoint not found' })
    }

    // ตรวจว่า scan ซ้ำไหม (unique constraint จะ throw ถ้าซ้ำ)
    try {
      await prisma.checkpointLog.create({
        data: { runnerId: runner.id, checkpointId, eventId },
      })
    } catch {
      return reply.status(409).send({ success: false, error: 'Already scanned this checkpoint' })
    }

    // บวก points ให้ runner
    const updated = await prisma.runner.update({
      where: { id: runner.id },
      data: { totalPoints: { increment: POINTS_PER_CHECKPOINT } },
    })

    // ส่ง push message แจ้งผลผ่าน LINE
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

  // GET /api/checkpoints/event/:eventId — ดู checkpoints ทั้งหมดของ event
  app.get('/event/:eventId', async (request, reply) => {
    const { eventId } = request.params as { eventId: string }

    const checkpoints = await prisma.checkpoint.findMany({
      where: { eventId },
      orderBy: { order: 'asc' },
    })

    return reply.send({ success: true, data: checkpoints })
  })
}
