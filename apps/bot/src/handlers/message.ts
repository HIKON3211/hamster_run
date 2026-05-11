import type { MessageEvent } from '@line/bot-sdk'
import { lineClient } from '@hamster-run/line-client'

// ─── Message Handler ──────────────────────────────────────────────────────────
// เรียกเมื่อ user ส่งข้อความมาใน chat
export async function handleMessage(event: MessageEvent) {
  const userId = event.source.userId
  if (!userId || event.message.type !== 'text') return

  const text = event.message.text.trim().toLowerCase()

  // ตัวอย่าง keyword routing
  // จริงๆ ควรใช้ Rich Menu เป็น primary navigation แทน keyword
  if (text === 'help' || text === 'ช่วยเหลือ') {
    await lineClient.replyMessage({
      replyToken: event.replyToken,
      messages: [
        {
          type: 'text',
          text: 'HamsterRun 🐹\n\nกดปุ่มในเมนูด้านล่างเพื่อ:\n• ดูโปรไฟล์นักวิ่ง\n• ดูข้อมูลงานวิ่ง\n• ดู Album รูปภาพ',
        },
      ],
    })
  }
}
