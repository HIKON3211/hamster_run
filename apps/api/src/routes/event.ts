import type { FastifyInstance } from 'fastify'
import { prisma } from '@hamster-run/db'

// ─── Event Routes ─────────────────────────────────────────────────────────────
// รวม endpoint เกี่ยวกับ "งานวิ่ง" (RunEvent)
// ทุก endpoint เป็น public — ไม่ต้อง auth เพราะเป็นข้อมูลที่เปิดให้ทุกคนดู
export async function eventRoute(app: FastifyInstance) {

  // ─── GET /api/events ────────────────────────────────────────────────────────
  // ดู event ทั้งหมดในระบบ
  // _request (มี _ ข้างหน้า) = บอก TS ว่ารู้ว่าไม่ได้ใช้ ไม่ต้องเตือน
  app.get('/', async (_request, reply) => {
    // findMany() + orderBy: เรียงจาก event ใหม่สุดก่อน
    const events = await prisma.runEvent.findMany({
      orderBy: { startDate: 'desc' },
    })
    return reply.send({ success: true, data: events })
  })

  // ─── GET /api/events/:id ────────────────────────────────────────────────────
  // ดูรายละเอียดของ 1 event + checkpoint ของงานนั้น
  app.get('/:id', async (request, reply) => {
    const { id } = request.params as { id: string }

    // findUnique = หา 1 row ตาม PK
    // include: { checkpoints: ... } = JOIN ดึง checkpoints มาด้วย (เรียงตาม order)
    const event = await prisma.runEvent.findUnique({
      where: { id },
      include: {
        checkpoints: { orderBy: { order: 'asc' } },
      },
    })

    // ไม่เจอ event → 404
    if (!event) {
      return reply.status(404).send({ success: false, error: 'Event not found' })
    }

    return reply.send({ success: true, data: event })
  })

  // ─── GET /api/events/:id/leaderboard ────────────────────────────────────────
  // อันดับนักวิ่งใน event นี้ จากจำนวน checkpoint ที่สแกน
  app.get('/:id/leaderboard', async (request, reply) => {
    const { id } = request.params as { id: string }

    // groupBy = SQL GROUP BY
    //   by: ['runnerId']            → จัดกลุ่มตาม runner
    //   _count: { checkpointId }    → นับ checkpoint ของแต่ละคน
    //   orderBy: นับมาก → น้อย
    //   take: 20                    → เอาแค่ top 20
    const leaderboard = await prisma.checkpointLog.groupBy({
      by: ['runnerId'],
      where: { eventId: id },
      _count: { checkpointId: true },
      orderBy: { _count: { checkpointId: 'desc' } },
      take: 20,
    })

    // ดึงข้อมูล runner ของ top 20 มาแนบ (เพื่อแสดงชื่อ/รูป)
    // .map() = แปลง array → array ใหม่ (ที่นี่: ดึงเฉพาะ runnerId)
    const runnerIds = leaderboard.map((l) => l.runnerId)

    // findMany + where id IN (...) = SQL: WHERE id IN (...)
    // select = เลือกเฉพาะ field ที่ต้องการ (ไม่ดึงทั้ง row → เร็วกว่า)
    const runners = await prisma.runner.findMany({
      where: { id: { in: runnerIds } },
      select: { id: true, displayName: true, pictureUrl: true, totalPoints: true },
    })

    // รวม leaderboard + ข้อมูล runner เข้าด้วยกัน + เพิ่ม rank
    // .find() = หา item แรกที่ตรงเงื่อนไข
    const result = leaderboard.map((l, index) => ({
      rank: index + 1,
      runner: runners.find((r) => r.id === l.runnerId),
      checkpointCount: l._count.checkpointId,
    }))

    return reply.send({ success: true, data: result })
  })
}
