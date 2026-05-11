import 'dotenv/config'
import Fastify from 'fastify'
import { webhookRoute } from './routes/webhook.js'

const app = Fastify({ logger: true })

// ─── Routes ───────────────────────────────────────────────────────────────────
app.register(webhookRoute, { prefix: '/webhook' })

// ─── Health Check ─────────────────────────────────────────────────────────────
app.get('/health', async () => ({ status: 'ok', service: 'bot' }))

// ─── Start ────────────────────────────────────────────────────────────────────
const start = async () => {
  try {
    const port = Number(process.env.PORT ?? 3000)
    await app.listen({ port, host: '0.0.0.0' })
    console.log(`Bot server running on port ${port}`)
  } catch (err) {
    app.log.error(err)
    process.exit(1)
  }
}

start()
