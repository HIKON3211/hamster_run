# 🐹 HamsterRun Test Git 1 

ระบบ Digital Gamification สำหรับงานวิ่ง ผ่าน LINE Official Account

---

## Structure

```
hamster_run/
├── apps/
│   ├── bot/          # LINE Webhook Server — รับ event จาก LINE Platform
│   ├── api/          # REST API Server — LIFF และ Dashboard เรียกใช้
│   ├── liff/         # LIFF Web App (React) — Runner Profile, Scan, Album
│   └── dashboard/    # Host Dashboard (React) — จัดการงาน, ดูข้อมูล
├── packages/
│   ├── db/           # Prisma schema + client (shared)
│   ├── line-client/  # LINE SDK wrapper (shared)
│   └── types/        # TypeScript types (shared)
└── infra/
    └── docker/       # Docker Compose, Dockerfiles
```

---

## Services & Ports

| Service   | Port | คำอธิบาย |
|-----------|------|----------|
| bot       | 3000 | รับ webhook จาก LINE |
| api       | 3001 | REST API สำหรับ LIFF + Dashboard |
| liff      | 5173 | Runner-facing web app (deploy Vercel) |
| dashboard | 5174 | Host dashboard (deploy Vercel) |
| postgres  | 5432 | Database |
| redis     | 6379 | Cache + Rate limit |

---

## Getting Started

### 1. ติดตั้ง dependencies

```bash
pnpm install
```

### 2. ตั้งค่า environment

```bash
cp .env.example .env
# แก้ไขค่าใน .env ให้ครบ
```

### 3. เปิด Database (Docker)

```bash
docker compose -f infra/docker/docker-compose.yml up postgres redis -d
```

### 4. Run DB migration

```bash
cd packages/db
pnpm db:generate
pnpm db:migrate
```

### 5. Dev mode (รัน all services พร้อมกัน)

```bash
pnpm dev
```

---

## Environment Variables

ดูที่ `.env.example` — ค่าที่ต้องกรอก:

| Variable | อธิบาย |
|---|---|
| `LINE_CHANNEL_ACCESS_TOKEN` | จาก LINE Developers Console |
| `LINE_CHANNEL_SECRET` | จาก LINE Developers Console |
| `DATABASE_URL` | PostgreSQL connection string |
| `REDIS_URL` | Redis connection string |
| `VITE_LIFF_ID` | LIFF ID จาก LINE Developers Console |
| `VITE_API_URL` | URL ของ API server |
| `JWT_SECRET` | Secret สำหรับ sign JWT |

---

## Flow หลัก

### QR Checkpoint Scan
```
นักวิ่งสแกน QR Code ที่จุด Checkpoint
  → เปิด LIFF (apps/liff) → /scan?checkpointId=xxx&eventId=xxx
  → LIFF ดึง LINE Access Token → POST /api/checkpoints/scan
  → API บันทึก CheckpointLog → บวก Points → Push Message แจ้ง LINE
  → Runner Profile อัพเดต
```

### LINE OA Follow
```
User เพิ่ม LINE OA เป็นเพื่อน
  → LINE ยิง follow event → apps/bot /webhook
  → Bot ดึง profile → upsert Runner ใน DB
  → Push welcome message
```

### Runner Profile (LIFF)
```
กดปุ่มใน Rich Menu → เปิด LIFF → /
  → LIFF init → getAccessToken
  → GET /api/runners/me
  → แสดง profile, คะแนน, ประวัติ checkpoint
```

---

## Scale Path

```
Phase 1 — Dev/MVP
  └── bot + api รันบน Railway free tier, LIFF/Dashboard บน Vercel

Phase 2 — งานขนาดกลาง
  ├── แยก bot / api เป็น 2 process แยก deploy
  └── เพิ่ม Redis queue รองรับ webhook spike

Phase 3 — Production / หลาย event
  ├── Containerize ด้วย Docker (ใช้ infra/docker ที่มีแล้ว)
  ├── ย้ายไป VPS หรือ Cloud (AWS/GCP)
  └── เพิ่ม DB read replica สำหรับ leaderboard query
```

---

## Tech Stack

| ส่วน | Stack |
|---|---|
| Backend | Node.js + TypeScript + Fastify |
| Database | PostgreSQL + Prisma ORM |
| Cache | Redis |
| Frontend | React + Vite + TailwindCSS |
| LINE | @line/bot-sdk + @line/liff |
| Package Manager | pnpm workspaces (monorepo) |
| Container | Docker + Docker Compose |
