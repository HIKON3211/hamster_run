import type { FastifyInstance } from 'fastify'
import { prisma } from '@hamster-run/db'
import { verifyLineToken } from '../middlewares/auth.js'

// ─── Album Routes ─────────────────────────────────────────────────────────────
// รวม endpoint เกี่ยวกับ "รูปภาพในงาน"
// แยกเป็น 2 กลุ่ม: รูปสาธารณะ (ใครก็ดูได้) กับ รูปส่วนตัว (เจ้าตัวเท่านั้น)
export async function albumRoute(app: FastifyInstance) {

  // ─── GET /api/album/event/:eventId/public ───────────────────────────────────
  // ดูรูปสาธารณะของ event นั้น (ไม่ต้อง auth)
  app.get('/event/:eventId/public', async (request, reply) => {
    const { eventId } = request.params as { eventId: string }

    // หา EventPhoto ที่ isPublic = true ของ event นี้
    // orderBy: เรียงรูปใหม่ขึ้นก่อน
    const photos = await prisma.eventPhoto.findMany({
      where: { eventId, isPublic: true },
      orderBy: { uploadedAt: 'desc' },
    })

    return reply.send({ success: true, data: photos })
  })

  // ─── GET /api/album/event/:eventId/mine ─────────────────────────────────────
  // ดูรูปของตัวเองใน event นั้น (ต้อง auth)
  // preHandler = ทำ verifyLineToken ก่อน → ถ้าผ่าน middleware แนบ runner ใน request
  app.get('/event/:eventId/mine', { preHandler: verifyLineToken }, async (request, reply) => {
    const runner = (request as any).runner
    const { eventId } = request.params as { eventId: string }

    // กรองด้วย runnerId เพื่อให้ได้แค่รูปของตัวเอง
    const photos = await prisma.eventPhoto.findMany({
      where: { eventId, runnerId: runner.id },
      orderBy: { uploadedAt: 'desc' },
    })

    return reply.send({ success: true, data: photos })
  })
}
