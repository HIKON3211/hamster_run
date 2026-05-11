import { messagingApi, middleware, MiddlewareConfig } from '@line/bot-sdk'

// ─── Config ───────────────────────────────────────────────────────────────────
const config = {
  channelAccessToken: process.env.LINE_CHANNEL_ACCESS_TOKEN ?? '',
  channelSecret: process.env.LINE_CHANNEL_SECRET ?? '',
}

// ─── Messaging API Client ─────────────────────────────────────────────────────
// ใช้สำหรับส่งข้อความหา user ผ่าน LINE Platform
export const lineClient = new messagingApi.MessagingApiClient(config)

// ─── Middleware ───────────────────────────────────────────────────────────────
// ใช้ใน Express/Fastify เพื่อ verify signature จาก LINE
export const lineMiddlewareConfig: MiddlewareConfig = {
  channelSecret: config.channelSecret,
}

export { middleware }

// ─── Helper: Push Message ─────────────────────────────────────────────────────
export async function pushTextMessage(userId: string, text: string) {
  return lineClient.pushMessage({
    to: userId,
    messages: [{ type: 'text', text }],
  })
}

// ─── Helper: Push Flex Message ────────────────────────────────────────────────
// ใช้สำหรับส่ง checkpoint result card หรือ runner profile card
export async function pushFlexMessage(
  userId: string,
  altText: string,
  contents: messagingApi.FlexContainer,
) {
  return lineClient.pushMessage({
    to: userId,
    messages: [{ type: 'flex', altText, contents }],
  })
}

export * from '@line/bot-sdk'
