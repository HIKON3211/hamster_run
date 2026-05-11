import type { FastifyRequest, FastifyReply } from 'fastify'
import { lineClient } from '@hamster-run/line-client'
import { prisma } from '@hamster-run/db'

// ─── LIFF Auth Middleware ─────────────────────────────────────────────────────
// LIFF ส่ง LINE Access Token มาใน Authorization header
// เราเอา token ไป verify กับ LINE เพื่อได้ userId จริง
export async function verifyLineToken(request: FastifyRequest, reply: FastifyReply) {
  const authHeader = request.headers.authorization
  if (!authHeader?.startsWith('Bearer ')) {
    return reply.status(401).send({ error: 'Missing authorization header' })
  }

  const accessToken = authHeader.replace('Bearer ', '')

  try {
    // verify token กับ LINE Platform
    const profile = await lineClient.getProfile(accessToken)

    // หา runner ใน DB จาก lineUserId
    const runner = await prisma.runner.findUnique({
      where: { lineUserId: profile.userId },
    })

    if (!runner) {
      return reply.status(404).send({ error: 'Runner not registered' })
    }

    // แนบ runner ไว้ใน request เพื่อใช้ใน route handler
    ;(request as any).runner = runner
  } catch {
    return reply.status(401).send({ error: 'Invalid LINE access token' })
  }
}
