import type { FastifyInstance } from 'fastify'
import { prisma } from '@hamster-run/db'
import { verifyLineToken } from '../middlewares/auth.js'

// ─── Album Routes ─────────────────────────────────────────────────────────────
export async function albumRoute(app: FastifyInstance) {

  // GET /api/album/event/:eventId/public — รูปกลาง ทุกคนเข้าถึงได้
  app.get('/event/:eventId/public', async (request, reply) => {
    const { eventId } = request.params as { eventId: string }

    const photos = await prisma.eventPhoto.findMany({
      where: { eventId, isPublic: true },
      orderBy: { uploadedAt: 'desc' },
    })

    return reply.send({ success: true, data: photos })
  })

  // GET /api/album/event/:eventId/mine — รูปส่วนตัว เจ้าตัวเท่านั้น (ต้อง auth)
  app.get('/event/:eventId/mine', { preHandler: verifyLineToken }, async (request, reply) => {
    const runner = (request as any).runner
    const { eventId } = request.params as { eventId: string }

    const photos = await prisma.eventPhoto.findMany({
      where: { eventId, runnerId: runner.id },
      orderBy: { uploadedAt: 'desc' },
    })

    return reply.send({ success: true, data: photos })
  })
}
