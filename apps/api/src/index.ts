// ─── Entry point ของ API server ─────────────────────────────────────────────
// ไฟล์นี้ทำหน้าที่: setup Fastify + register plugin + register route + start server

import 'dotenv/config'                                  // โหลดค่าจาก .env เข้า process.env
import Fastify from 'fastify'                           // web framework หลัก (เร็วกว่า express)
import cors from '@fastify/cors'                        // plugin จัดการ CORS (cross-origin)
import jwt from '@fastify/jwt'                          // plugin จัดการ JWT token
import { runnerRoute } from './routes/runner.js'        // route นักวิ่ง
import { checkpointRoute } from './routes/checkpoint.js'// route เช็คพอยต์
import { eventRoute } from './routes/event.js'          // route งานวิ่ง
import { albumRoute } from './routes/album.js'          // route อัลบั้มรูป

// สร้าง instance ของ Fastify พร้อมเปิด logger ในตัว
const app = Fastify({ logger: true })

// ─── Plugins ──────────────────────────────────────────────────────────────────
// register() = วิธีติดตั้ง plugin ของ Fastify
// await = รอ plugin โหลดเสร็จก่อนไปขั้นถัดไป

// CORS: อนุญาตให้ LIFF (อยู่คนละ domain) เรียก API ได้
await app.register(cors, {
  origin: process.env.LIFF_URL ?? '*', // dev: ทุก domain, prod: ล็อคเฉพาะ LIFF
})

// JWT: ติดตั้งเครื่องมือ sign/verify token (ใช้กับ session ภายในระบบ)
await app.register(jwt, {
  secret: process.env.JWT_SECRET ?? 'dev-secret-change-in-production',
})

// ─── Routes ───────────────────────────────────────────────────────────────────
// register route แต่ละกลุ่ม + กำหนด prefix ของ URL
// เช่น runnerRoute มี GET '/me' → URL จริงคือ GET /api/runners/me
app.register(runnerRoute,     { prefix: '/api/runners' })
app.register(checkpointRoute, { prefix: '/api/checkpoints' })
app.register(eventRoute,      { prefix: '/api/events' })
app.register(albumRoute,      { prefix: '/api/album' })

// ─── Health Check ─────────────────────────────────────────────────────────────
// endpoint ง่ายๆ ไว้เช็คว่า server ยังเป็นๆ อยู่ไหม (สำหรับ monitoring)
app.get('/health', async () => ({ status: 'ok', service: 'api' }))

// ─── Start ────────────────────────────────────────────────────────────────────
// function เริ่ม server (ทำเป็น async เพื่อใช้ try/catch ได้)
const start = async () => {
  try {
    // อ่าน port จาก env, ถ้าไม่มีใช้ 3001
    // Number(...) แปลง string → number เพราะ env เป็น string เสมอ
    const port = Number(process.env.PORT ?? 3001)

    // เริ่มฟัง request ที่ port นี้ (host 0.0.0.0 = รับจากทุก network interface)
    await app.listen({ port, host: '0.0.0.0' })
    console.log(`API server running on port ${port}`)
  } catch (err) {
    app.log.error(err)
    process.exit(1)                                      // ออกจาก process ด้วย code 1 = error
  }
}

start()                                                  // เรียก function เริ่ม server
