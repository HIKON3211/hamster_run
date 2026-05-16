import type { FastifyRequest, FastifyReply } from 'fastify'
import { lineClient } from '@hamster-run/line-client'
import { prisma } from '@hamster-run/db'

// ─── LIFF Auth Middleware ─────────────────────────────────────────────────────
// Middleware = function ที่ทำงาน "ก่อน" route handler หลัก
//   ถ้า reply.send() ใน middleware → route handler จะไม่ทำงานเลย (auth fail)
//   ถ้าไม่ reply → ไปทำ route handler ต่อ (auth ผ่าน)
//
// Flow:
//   1. LIFF ส่ง LINE Access Token มาใน header: Authorization: Bearer <token>
//   2. เอา token ไป verify กับ LINE Platform → ได้ userId จริง
//   3. หา runner ใน DB → แนบ runner ไว้ใน request เพื่อให้ route handler ใช้ต่อ
export async function verifyLineToken(request: FastifyRequest, reply: FastifyReply) {
  // ดึงค่า header 'Authorization' ออกมา
  const authHeader = request.headers.authorization

  // ตรวจว่ามี header และขึ้นต้นด้วย 'Bearer ' หรือไม่
  // ?. = optional chaining (ถ้า authHeader เป็น undefined ก็ไม่ error)
  if (!authHeader?.startsWith('Bearer ')) {
    return reply.status(401).send({ error: 'Missing authorization header' })
  }

  // ตัดคำว่า 'Bearer ' ออก เหลือเฉพาะ token จริง
  const accessToken = authHeader.replace('Bearer ', '')

  try {
    // เรียก LINE API เพื่อ verify token + ดึง profile ของ user
    // ถ้า token ไม่ถูก → throw error → ตกไป catch
    const profile = await lineClient.getProfile(accessToken)

    // หา runner ในฐานข้อมูลจาก lineUserId ที่ได้จาก LINE
    const runner = await prisma.runner.findUnique({
      where: { lineUserId: profile.userId },
    })

    // ถ้ายังไม่เคยลงทะเบียน (ยังไม่ follow OA) → reject
    if (!runner) {
      return reply.status(404).send({ error: 'Runner not registered' })
    }

    // แนบ runner ไว้ใน request → route handler หยิบไปใช้ได้
    // (request as any) = บอก TypeScript ว่าไม่ต้อง check type ตรงนี้
    // ; ข้างหน้า = ป้องกัน JS ตีความว่าเป็น expression ต่อจากบรรทัดก่อน
    ;(request as any).runner = runner
  } catch {
    // token ผิด/หมดอายุ → 401
    return reply.status(401).send({ error: 'Invalid LINE access token' })
  }
}
