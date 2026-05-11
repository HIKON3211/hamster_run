import type { FastifyInstance } from 'fastify'
import crypto from 'crypto'
import { handleFollow } from '../handlers/follow.js'
import { handleMessage } from '../handlers/message.js'
import { handlePostback } from '../handlers/postback.js'
import type { WebhookEvent } from '@line/bot-sdk'

// ─── Webhook Route ────────────────────────────────────────────────────────────
// LINE Platform จะ POST มาที่ /webhook ทุกครั้งที่มี event
export async function webhookRoute(app: FastifyInstance) {
  app.post('/', {
    config: { rawBody: true }, // ต้องการ raw body เพื่อ verify signature
  }, async (request, reply) => {

    // 1. Verify signature จาก LINE (ป้องกัน request ปลอม)
    const signature = request.headers['x-line-signature'] as string
    const channelSecret = process.env.LINE_CHANNEL_SECRET ?? ''
    const body = JSON.stringify(request.body)
    const hash = crypto
      .createHmac('SHA256', channelSecret)
      .update(body)
      .digest('base64')

    if (hash !== signature) {
      return reply.status(401).send({ error: 'Invalid signature' })
    }

    // 2. Parse events และ dispatch ไปยัง handler ที่เหมาะสม
    const { events } = request.body as { events: WebhookEvent[] }

    await Promise.all(
      events.map(async (event) => {
        switch (event.type) {
          case 'follow':
            return handleFollow(event)
          case 'message':
            return handleMessage(event)
          case 'postback':
            return handlePostback(event)
          default:
            // event อื่นๆ ที่ยังไม่ handle (unfollow, join, leave ฯลฯ)
            app.log.info({ type: event.type }, 'Unhandled event type')
        }
      }),
    )

    return reply.status(200).send({ ok: true })
  })
}
