import type { FastifyInstance } from 'fastify'
import { prisma } from '@hamster-run/db'

// ─── Event Routes ─────────────────────────────────────────────────────────────
// ใช้ดูข้อมูลงานวิ่ง, แผนที่, ตารางเวลา — ไม่ต้อง auth (public)
export async function eventRoute(app: FastifyInstance) {

  // GET /api/events — ดู event ทั้งหมด
  app.get('/', async (_request, reply) => {
    const events = await prisma.runEvent.findMany({
      orderBy: { startDate: 'desc' },
    })
    return reply.send({ success: true, data: events })
  })

  // GET /api/events/:id — ดูรายละเอียด event
  app.get('/:id', async (request, reply) => {
    const { id } = request.params as { id: string }

    const event = await prisma.runEvent.findUnique({
      where: { id },
      include: {
        checkpoints: { orderBy: { order: 'asc' } },
      },
    })

    if (!event) {
      return reply.status(404).send({ success: false, error: 'Event not found' })
    }

    return reply.send({ success: true, data: event })
  })

  // GET /api/events/:id/leaderboard — อันดับนักวิ่งใน event
  app.get('/:id/leaderboard', async (request, reply) => {
    const { id } = request.params as { id: string }

    // นับจำนวน checkpoint ที่แต่ละคน scan ในงานนี้
    const leaderboard = await prisma.checkpointLog.groupBy({
      by: ['runnerId'],
      where: { eventId: id },
      _count: { checkpointId: true },
      orderBy: { _count: { checkpointId: 'desc' } },
      take: 20,
    })

    // ดึงข้อมูล runner มาแนบ
    const runnerIds = leaderboard.map((l) => l.runnerId)
    const runners = await prisma.runner.findMany({
      where: { id: { in: runnerIds } },
      select: { id: true, displayName: true, pictureUrl: true, totalPoints: true },
    })

    const result = leaderboard.map((l, index) => ({
      rank: index + 1,
      runner: runners.find((r) => r.id === l.runnerId),
      checkpointCount: l._count.checkpointId,
    }))

    return reply.send({ success: true, data: result })
  })
}
