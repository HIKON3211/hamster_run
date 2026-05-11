import type { FollowEvent } from '@line/bot-sdk'
import { lineClient, pushTextMessage } from '@hamster-run/line-client'
import { prisma } from '@hamster-run/db'

// ─── Follow Handler ───────────────────────────────────────────────────────────
// เรียกเมื่อ user เพิ่ม LINE OA เป็นเพื่อน
export async function handleFollow(event: FollowEvent) {
  const userId = event.source.userId
  if (!userId) return

  // ดึง profile จาก LINE
  const profile = await lineClient.getProfile(userId)

  // บันทึก runner ลง DB (ถ้ายังไม่มี)
  await prisma.runner.upsert({
    where: { lineUserId: userId },
    update: { displayName: profile.displayName, pictureUrl: profile.pictureUrl },
    create: {
      lineUserId: userId,
      displayName: profile.displayName,
      pictureUrl: profile.pictureUrl,
      registeredDistance: '5K', // default, แก้ผ่าน profile ได้ทีหลัง
    },
  })

  // ส่ง welcome message
  await pushTextMessage(
    userId,
    `ยินดีต้อนรับสู่ HamsterRun! 🐹\nกดเมนูด้านล่างเพื่อดูข้อมูลงานวิ่งและโปรไฟล์ของคุณได้เลย`,
  )
}
