import 'dotenv/config'
import Fastify from 'fastify'
import cors from '@fastify/cors'
import jwt from '@fastify/jwt'
import { runnerRoute } from './routes/runner.js'
import { checkpointRoute } from './routes/checkpoint.js'
import { eventRoute } from './routes/event.js'
import { albumRoute } from './routes/album.js'

const app = Fastify({ logger: true })

// ─── Plugins ──────────────────────────────────────────────────────────────────
await app.register(cors, {
  origin: process.env.LIFF_URL ?? '*', // production: ล็อคเฉพาะ LIFF domain
})

await app.register(jwt, {
  secret: process.env.JWT_SECRET ?? 'dev-secret-change-in-production',
})

// ─── Routes ───────────────────────────────────────────────────────────────────
app.register(runnerRoute,     { prefix: '/api/runners' })
app.register(checkpointRoute, { prefix: '/api/checkpoints' })
app.register(eventRoute,      { prefix: '/api/events' })
app.register(albumRoute,      { prefix: '/api/album' })

// ─── Health Check ─────────────────────────────────────────────────────────────
app.get('/health', async () => ({ status: 'ok', service: 'api' }))

// ─── Start ────────────────────────────────────────────────────────────────────
const start = async () => {
  try {
    const port = Number(process.env.PORT ?? 3001)
    await app.listen({ port, host: '0.0.0.0' })
    console.log(`API server running on port ${port}`)
  } catch (err) {
    app.log.error(err)
    process.exit(1)
  }
}

start()
