import type { PostbackEvent } from '@line/bot-sdk'
import { lineClient } from '@hamster-run/line-client'

// ─── Postback Handler ─────────────────────────────────────────────────────────
// เรียกเมื่อ user กดปุ่มใน Rich Menu หรือ Flex Message ที่มี action type = postback
// data จะเป็น query string เช่น "action=profile" หรือ "action=scan&checkpointId=xxx"
export async function handlePostback(event: PostbackEvent) {
  const userId = event.source.userId
  if (!userId) return

  const params = new URLSearchParams(event.postback.data)
  const action = params.get('action')

  switch (action) {
    case 'profile':
      // Rich Menu กดดู profile → บอก user ให้เปิด LIFF
      await lineClient.replyMessage({
        replyToken: event.replyToken,
        messages: [{ type: 'text', text: 'กำลังเปิดโปรไฟล์...' }],
      })
      break

    default:
      await lineClient.replyMessage({
        replyToken: event.replyToken,
        messages: [{ type: 'text', text: 'ไม่รู้จัก action นี้' }],
      })
  }
}
