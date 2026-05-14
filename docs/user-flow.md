# HamsterRun User Flow

เอกสารนี้สรุปภาพรวมการทำงานของระบบ HamsterRun จากมุมผู้ใช้และทีมงาน โดยอ้างอิงจากโค้ดใน repository ปัจจุบัน

## 1. ภาพรวมระบบ

HamsterRun เป็นระบบ Digital Gamification สำหรับงานวิ่ง โดยใช้ LINE Official Account เป็นช่องทางหลักในการเข้าถึงผู้ใช้ และใช้ LIFF เป็น web app ที่เปิดภายใน LINE

ระบบแบ่งออกเป็น 4 application หลัก

| ส่วน | path | หน้าที่ |
|---|---|---|
| LINE Bot | `apps/bot` | รับ webhook จาก LINE Platform เช่น follow, message, postback |
| API Server | `apps/api` | ให้บริการ REST API สำหรับ LIFF และ dashboard |
| LIFF App | `apps/liff` | หน้าจอที่นักวิ่งใช้งาน เช่น profile, scan checkpoint, album |
| Dashboard | `apps/dashboard` | หน้าจอสำหรับ host หรือทีมงานดูภาพรวมและจัดการงาน |

และมี shared packages ดังนี้

| Package | path | หน้าที่ |
|---|---|---|
| Database | `packages/db` | Prisma schema และ Prisma client |
| LINE Client | `packages/line-client` | wrapper สำหรับ LINE Messaging API |
| Types | `packages/types` | shared TypeScript types ระหว่าง services |

## 2. ประเภทผู้ใช้ในระบบ

### 2.1 Runner หรือนักวิ่ง

นักวิ่งคือผู้ใช้ LINE ที่เพิ่ม LINE OA ของ HamsterRun เป็นเพื่อนแล้ว ระบบจะสร้างข้อมูล `Runner` ใน database โดยผูกกับ `lineUserId`

สิ่งที่นักวิ่งทำได้จาก flow ปัจจุบัน

- เพิ่ม LINE OA แล้วถูกลงทะเบียนเป็น runner อัตโนมัติ
- เปิดหน้า profile ผ่าน LIFF
- ดูชื่อ รูปโปรไฟล์ ระยะวิ่ง คะแนนรวม และหมายเลข bib
- สแกน QR checkpoint เพื่อเก็บคะแนน
- ดูข้อมูลงานวิ่งและรายการ checkpoints
- ดู album รูปภาพ แยกเป็นรูปงานและรูปของตัวเอง
- ส่งข้อความ `help` หรือ `ช่วยเหลือ` ใน LINE เพื่อดูคำแนะนำเบื้องต้น

### 2.2 Host หรือทีมงานจัดงาน

Host คือผู้ดูแลระบบผ่าน dashboard

จากโค้ดปัจจุบัน dashboard มีโครงหน้าใช้งานแล้ว แต่หลายส่วนยังเป็น placeholder หรือ TODO

สิ่งที่ dashboard ตั้งใจรองรับ

- ดูภาพรวมงาน เช่น จำนวน runner, จำนวน checkpoint scans, active event
- ดูรายชื่อนักวิ่ง พร้อมระยะวิ่ง, bib, คะแนน
- ดูและจัดการ checkpoints
- ดู QR code ของ checkpoint
- ดูจำนวนคนที่ผ่านแต่ละ checkpoint
- upload หรือจัดการรูปใน event album

สถานะปัจจุบันของ dashboard

- `Overview` ใช้ mock data
- `Runners` ยังไม่เชื่อม API จริง
- `Checkpoints` ยังเป็น placeholder
- `Album` ยังเป็น placeholder
- ยังไม่พบ dashboard authentication ในโค้ดปัจจุบัน

## 3. Flow หลักของนักวิ่ง

### 3.1 Flow: เพิ่ม LINE OA เป็นเพื่อน

เป้าหมายของ flow นี้คือสร้างข้อมูลนักวิ่งในระบบจาก LINE profile

ลำดับการทำงาน

1. นักวิ่งเพิ่ม LINE Official Account ของ HamsterRun เป็นเพื่อน
2. LINE Platform ส่ง webhook event ชนิด `follow` ไปที่ bot server
3. Bot รับ request ที่ endpoint:

```text
POST /webhook
```

4. Bot ตรวจสอบ `x-line-signature` เพื่อยืนยันว่า request มาจาก LINE จริง
5. Bot dispatch event ไปที่ `handleFollow`
6. `handleFollow` ดึง `userId` จาก event
7. Bot เรียก LINE profile API เพื่อดึงข้อมูลผู้ใช้
8. ระบบบันทึกหรืออัปเดตข้อมูลในตาราง `Runner` ด้วย `upsert`
9. ถ้าเป็น runner ใหม่ ระบบสร้างข้อมูลโดยมีค่าเริ่มต้น:

```text
registeredDistance = "5K"
totalPoints = 0
```

10. Bot ส่ง welcome message กลับไปหาผู้ใช้ใน LINE

ข้อมูลที่ถูกบันทึก

| field | ที่มา | หมายเหตุ |
|---|---|---|
| `lineUserId` | LINE event source | ใช้เป็น unique identity |
| `displayName` | LINE profile | ชื่อที่แสดงใน LINE |
| `pictureUrl` | LINE profile | รูป profile จาก LINE |
| `registeredDistance` | ระบบกำหนด default | ค่าเริ่มต้นคือ `5K` |

ผลลัพธ์ที่ผู้ใช้เห็น

- ได้รับข้อความต้อนรับใน LINE
- สามารถเปิด LIFF เพื่อดู profile ได้หลังจากระบบสร้าง runner แล้ว

ข้อควรระวัง

- ถ้าผู้ใช้ยังไม่ได้ follow LINE OA หรือยังไม่มี record ใน `Runner` แล้วเปิด LIFF ที่ต้อง auth จะเจอ error `Runner not registered`

## 4. Flow: เปิดหน้า Runner Profile

เป้าหมายของ flow นี้คือให้นักวิ่งดูข้อมูลส่วนตัวและคะแนนรวม

หน้าจอที่เกี่ยวข้อง

```text
apps/liff/src/pages/ProfilePage.tsx
```

Route ใน LIFF

```text
/
```

API ที่เกี่ยวข้อง

```text
GET /api/runners/me
```

ลำดับการทำงาน

1. นักวิ่งเปิด LIFF จาก Rich Menu หรือ link ที่ชี้ไปหน้า `/`
2. LIFF app เริ่มทำงานที่ `App.tsx`
3. ระบบเรียก `liff.init` ด้วยค่า `VITE_LIFF_ID`
4. เมื่อ LIFF ready แล้ว route `/` จะแสดง `ProfilePage`
5. `ProfilePage` เรียก `liff.getAccessToken()`
6. Frontend ส่ง request ไปที่ API:

```http
GET /api/runners/me
Authorization: Bearer <LINE_ACCESS_TOKEN>
```

7. API middleware `verifyLineToken` ตรวจสอบ access token
8. Middleware เรียก LINE API เพื่อดึง profile จาก token
9. API หา `Runner` จาก `lineUserId`
10. ถ้าพบ runner จะส่งข้อมูลกลับไปที่ LIFF
11. LIFF แสดงข้อมูล profile

ข้อมูลที่แสดงในหน้า Profile ปัจจุบัน

| ข้อมูล | field |
|---|---|
| รูป profile | `pictureUrl` |
| ชื่อนักวิ่ง | `displayName` |
| ระยะวิ่ง | `registeredDistance` |
| คะแนนรวม | `totalPoints` |
| หมายเลข bib | `bibNumber` |

สถานะ error ที่เป็นไปได้

| สถานการณ์ | ผลลัพธ์ |
|---|---|
| LIFF init ไม่สำเร็จ | แสดง `LIFF Error` |
| API ไม่พบ runner | แสดง `ไม่พบข้อมูลนักวิ่ง` |
| ไม่มี authorization header | API ตอบ `401 Missing authorization header` |
| token ไม่ถูกต้อง | API ตอบ `401 Invalid LINE access token` |
| runner ยังไม่ถูกลงทะเบียน | API ตอบ `404 Runner not registered` |

หมายเหตุ

- ใน route `PATCH /api/runners/me` มี API สำหรับแก้ไข `registeredDistance` แล้ว
- แต่ใน UI ปัจจุบันยังไม่มี form ให้แก้ไขระยะวิ่ง
- ใน comment ของ `ProfilePage` มี TODO เรื่องประวัติ checkpoint และรางวัล

## 5. Flow: สแกน QR Checkpoint

เป้าหมายของ flow นี้คือให้นักวิ่งเก็บ checkpoint และรับคะแนน

หน้าจอที่เกี่ยวข้อง

```text
apps/liff/src/pages/ScanPage.tsx
```

Route ใน LIFF

```text
/scan?checkpointId=<CHECKPOINT_ID>&eventId=<EVENT_ID>
```

API ที่เกี่ยวข้อง

```text
POST /api/checkpoints/scan
```

คะแนนต่อ checkpoint

```text
100 คะแนน
```

ลำดับการทำงาน

1. ทีมงานเตรียม QR code สำหรับ checkpoint
2. QR code ต้องเปิด LIFF ด้วย query string:

```text
/scan?checkpointId=xxx&eventId=xxx
```

3. นักวิ่งสแกน QR code ที่จุด checkpoint
4. LIFF เปิดหน้า `ScanPage`
5. `ScanPage` อ่านค่า `checkpointId` และ `eventId` จาก URL
6. ถ้าขาดค่าใดค่าหนึ่ง ระบบแสดง error:

```text
QR Code ไม่ถูกต้อง
```

7. ถ้าค่าครบ ระบบเรียก `liff.getAccessToken()`
8. Frontend ส่ง request ไปที่ API:

```http
POST /api/checkpoints/scan
Authorization: Bearer <LINE_ACCESS_TOKEN>
Content-Type: application/json

{
  "checkpointId": "xxx",
  "eventId": "xxx"
}
```

9. API ตรวจสอบ LINE token ผ่าน `verifyLineToken`
10. API หา runner จาก `lineUserId`
11. API ตรวจสอบว่า checkpoint มีอยู่จริงหรือไม่
12. API สร้าง `CheckpointLog`
13. Database ป้องกันการสแกน checkpoint ซ้ำด้วย unique constraint:

```text
@@unique([runnerId, checkpointId])
```

14. ถ้ายังไม่เคย scan checkpoint นี้ ระบบเพิ่มคะแนนให้ runner:

```text
totalPoints += 100
```

15. API ส่ง Flex Message ไปที่ LINE เพื่อแจ้งว่าสแกนสำเร็จ
16. API ส่งผลลัพธ์กลับไปที่ LIFF
17. LIFF แสดงหน้าสำเร็จพร้อมชื่อ checkpoint, คะแนนที่ได้รับ, คะแนนรวม
18. ผู้ใช้กดปุ่ม `ปิด` เพื่อปิด LIFF window

ผลลัพธ์ที่ผู้ใช้เห็นใน LIFF

- icon สำเร็จ
- ชื่อ checkpoint
- คะแนนที่ได้รับ เช่น `+100 คะแนน`
- คะแนนรวมปัจจุบัน
- ปุ่มปิด

ผลลัพธ์ที่ผู้ใช้เห็นใน LINE

- ได้รับ Flex Message แจ้งว่า:
  - ผ่าน checkpoint แล้ว
  - ชื่อ checkpoint
  - คะแนนที่ได้รับ
  - คะแนนรวม

กรณี error ที่เป็นไปได้

| สถานการณ์ | API response | สิ่งที่ผู้ใช้เห็น |
|---|---|---|
| QR ไม่มี `checkpointId` หรือ `eventId` | ไม่เรียก API | `QR Code ไม่ถูกต้อง` |
| checkpoint ไม่มีจริง | `404 Checkpoint not found` | แสดงข้อความ error |
| scan checkpoint เดิมซ้ำ | `409 Already scanned this checkpoint` | แสดงข้อความ error |
| token ไม่ถูกต้อง | `401 Invalid LINE access token` | แสดงข้อความ error |
| runner ไม่มีในระบบ | `404 Runner not registered` | แสดงข้อความ error |

ข้อสังเกตเชิงระบบ

- ตอนนี้ตรวจว่า `checkpointId` มีจริง แต่ยังไม่ได้ตรวจเข้มว่า checkpoint นั้นอยู่ภายใต้ `eventId` ที่ส่งมาจริงหรือไม่
- ถ้าต้องการความถูกต้องสูง ควร validate ว่า `checkpoint.eventId === eventId`
- คะแนนเป็นค่าคงที่ในโค้ด `POINTS_PER_CHECKPOINT = 100`

## 6. Flow: ดูข้อมูลงานวิ่ง

เป้าหมายของ flow นี้คือให้นักวิ่งดูรายละเอียด event และรายการ checkpoints

หน้าจอที่เกี่ยวข้อง

```text
apps/liff/src/pages/EventInfoPage.tsx
```

Route ใน LIFF

```text
/event/:eventId
```

API ที่เกี่ยวข้อง

```text
GET /api/events/:id
```

ลำดับการทำงาน

1. นักวิ่งเปิด LIFF ไปที่ path `/event/:eventId`
2. Frontend อ่าน `eventId` จาก URL params
3. Frontend เรียก API:

```http
GET /api/events/<EVENT_ID>
```

4. API ค้นหา `RunEvent` จาก database
5. API include checkpoints ของ event นั้น โดยเรียงตาม `order`
6. Frontend แสดงข้อมูล event

ข้อมูลที่แสดงในหน้าจอปัจจุบัน

| ข้อมูล | field |
|---|---|
| ชื่องาน | `event.name` |
| รายละเอียด | `event.description` |
| รายการ checkpoint | `event.checkpoints` |
| ลำดับ checkpoint | `checkpoint.order` |
| ชื่อ checkpoint | `checkpoint.name` |

กรณี error ที่เป็นไปได้

| สถานการณ์ | ผลลัพธ์ |
|---|---|
| กำลังโหลด | แสดง `กำลังโหลด...` |
| ไม่พบ event | แสดง `ไม่พบข้อมูลงาน` |

หมายเหตุ

- API event เป็น public route ไม่ต้อง auth
- ใน comment ระบุว่าเป็น Race Guide สำหรับแผนที่เส้นทาง จุดบริการน้ำ และตารางเวลา
- แต่ UI ปัจจุบันแสดงเฉพาะชื่องาน รายละเอียด และ checkpoint list

## 7. Flow: ดู Album รูปภาพ

เป้าหมายของ flow นี้คือให้นักวิ่งดูรูปภาพของงานและรูปส่วนตัว

หน้าจอที่เกี่ยวข้อง

```text
apps/liff/src/pages/AlbumPage.tsx
```

Route ใน LIFF

```text
/album?eventId=<EVENT_ID>
```

API ที่เกี่ยวข้อง

```text
GET /api/album/event/:eventId/public
GET /api/album/event/:eventId/mine
```

ลำดับการทำงาน

1. นักวิ่งเปิด LIFF ไปที่ `/album?eventId=xxx`
2. Frontend อ่าน `eventId` จาก query string
3. ค่าเริ่มต้นของ tab คือ `public`
4. ถ้าอยู่ tab `รูปงาน` ระบบเรียก:

```http
GET /api/album/event/<EVENT_ID>/public
```

5. API ดึงรูปที่มีเงื่อนไข:

```text
eventId = <EVENT_ID>
isPublic = true
```

6. ถ้านักวิ่งกด tab `รูปของฉัน` ระบบเรียก:

```http
GET /api/album/event/<EVENT_ID>/mine
Authorization: Bearer <LINE_ACCESS_TOKEN>
```

7. API verify LINE token แล้วหา runner
8. API ดึงรูปที่มีเงื่อนไข:

```text
eventId = <EVENT_ID>
runnerId = <RUNNER_ID>
```

9. Frontend แสดงรูปเป็น grid 3 columns
10. ถ้าไม่มีรูป จะแสดง `ยังไม่มีรูปภาพ`

ประเภทของรูปในระบบ

| ประเภท | เงื่อนไขใน DB | ใครเห็น |
|---|---|---|
| รูปงาน | `isPublic = true` | ทุกคนที่มี eventId |
| รูปส่วนตัว | `runnerId = runner.id` | เฉพาะเจ้าของรูป |

ข้อสังเกต

- Endpoint รูป public ไม่ต้อง auth
- Endpoint รูปของฉันต้อง auth
- UI ส่ง Authorization header ทั้งสองกรณี แม้ public endpoint จะไม่จำเป็นต้องใช้
- ยังไม่พบ flow upload รูปที่ implement แล้วใน API

## 8. Flow: ส่งข้อความใน LINE เพื่อขอความช่วยเหลือ

เป้าหมายของ flow นี้คือให้ผู้ใช้พิมพ์ keyword เพื่อดูคำแนะนำ

Webhook ที่เกี่ยวข้อง

```text
POST /webhook
```

Handler ที่เกี่ยวข้อง

```text
apps/bot/src/handlers/message.ts
```

ลำดับการทำงาน

1. ผู้ใช้ส่งข้อความหา LINE OA
2. LINE Platform ส่ง event ชนิด `message` เข้า bot
3. Bot รับเฉพาะ message ที่เป็น text
4. Bot แปลงข้อความเป็น lowercase และ trim
5. ถ้าข้อความเป็น `help` หรือ `ช่วยเหลือ`
6. Bot reply message กลับไปด้วยคำแนะนำ

ข้อความที่ระบบรองรับในปัจจุบัน

```text
help
ช่วยเหลือ
```

เนื้อหาที่ตอบกลับ

- แนะนำให้กดเมนูด้านล่างเพื่อดู profile
- ดูข้อมูลงานวิ่ง
- ดู album รูปภาพ

ข้อสังเกต

- ใน comment ระบุว่า production flow ควรใช้ Rich Menu เป็น primary navigation มากกว่า keyword
- ข้อความอื่นนอกจาก `help` และ `ช่วยเหลือ` จะไม่มี response

## 9. Flow: Rich Menu / Postback

เป้าหมายของ flow นี้คือรองรับการกด action จาก LINE Rich Menu หรือ Flex Message

Handler ที่เกี่ยวข้อง

```text
apps/bot/src/handlers/postback.ts
```

ลำดับการทำงาน

1. ผู้ใช้กดปุ่มที่ส่ง postback data มา
2. LINE Platform ส่ง event ชนิด `postback` เข้า bot
3. Bot อ่าน `event.postback.data`
4. Bot parse data ด้วย `URLSearchParams`
5. Bot อ่านค่า `action`
6. ถ้า `action=profile` ระบบ reply:

```text
กำลังเปิดโปรไฟล์...
```

7. ถ้า action ไม่รู้จัก ระบบ reply:

```text
ไม่รู้จัก action นี้
```

สถานะปัจจุบัน

- มี handler สำหรับ `action=profile`
- ยังไม่เห็น logic ที่เปิด LIFF โดยตรงจาก postback
- โดยปกติ LINE Rich Menu ที่เปิด LIFF ควรใช้ URI action ไปที่ LIFF URL โดยตรง

## 10. Flow ฝั่ง Host Dashboard

Dashboard อยู่ที่

```text
apps/dashboard
```

Route หลักของ dashboard

| Route | Page | สถานะ |
|---|---|---|
| `/` | Overview | มี UI และ mock data |
| `/runners` | Runners | มี UI table แต่ยังไม่มี API จริง |
| `/checkpoints` | Checkpoints | Placeholder |
| `/album` | Album | Placeholder |

### 10.1 Overview

หน้าจอที่เกี่ยวข้อง

```text
apps/dashboard/src/pages/OverviewPage.tsx
```

ข้อมูลที่แสดงปัจจุบัน

| Card | ค่าในโค้ดปัจจุบัน |
|---|---|
| Runners | `120` |
| Checkpoint Scans | `430` |
| Active Event | `HamsterRun 2025` |

สถานะ

- ยังไม่ได้ fetch จาก API
- มี TODO สำหรับ chart แสดง scans per checkpoint

### 10.2 Runners

หน้าจอที่เกี่ยวข้อง

```text
apps/dashboard/src/pages/RunnersPage.tsx
```

ข้อมูลที่ตั้งใจแสดง

| Column | field |
|---|---|
| ชื่อ | `displayName` |
| ระยะ | `registeredDistance` |
| Bib | `bibNumber` |
| คะแนน | `totalPoints` |

สถานะ

- ตอนนี้ set runners เป็น empty array
- ยังไม่มี admin endpoint `GET /api/runners`
- ถ้าไม่มีข้อมูล จะแสดง `ยังไม่มีนักวิ่ง`

### 10.3 Checkpoints

หน้าจอที่เกี่ยวข้อง

```text
apps/dashboard/src/pages/CheckpointsPage.tsx
```

สิ่งที่ตั้งใจทำตาม comment

- เลือก event
- แสดง checkpoint list
- แสดง QR code
- แสดงจำนวน scans

สถานะ

- ยังเป็น placeholder
- แสดงข้อความ `เลือก Event เพื่อดู Checkpoint`

### 10.4 Album

หน้าจอที่เกี่ยวข้อง

```text
apps/dashboard/src/pages/AlbumPage.tsx
```

สิ่งที่ตั้งใจทำตาม comment

- upload รูปกิจกรรม
- จัดการรูป public
- assign รูปให้ runner

สถานะ

- ยังเป็น placeholder
- แสดงข้อความ `อัพโหลดรูปกิจกรรม`
- ยังไม่พบ API upload photo ในโค้ดปัจจุบัน

## 11. API Summary

### 11.1 Runner API

Base path

```text
/api/runners
```

| Method | Path | Auth | หน้าที่ |
|---|---|---|---|
| GET | `/me` | LINE token | ดู profile ตัวเอง |
| GET | `/me/checkpoints` | LINE token | ดูประวัติ checkpoint ของตัวเอง |
| PATCH | `/me` | LINE token | แก้ไขระยะวิ่ง |

หมายเหตุ

- `GET /me/checkpoints` มี API แล้ว แต่หน้า Profile ยังไม่ได้นำมาแสดง
- `PATCH /me` มี API แล้ว แต่ UI ยังไม่มี form แก้ไข

### 11.2 Checkpoint API

Base path

```text
/api/checkpoints
```

| Method | Path | Auth | หน้าที่ |
|---|---|---|---|
| POST | `/scan` | LINE token | บันทึกการ scan checkpoint |
| GET | `/event/:eventId` | ไม่ต้อง auth | ดู checkpoints ทั้งหมดของ event |

### 11.3 Event API

Base path

```text
/api/events
```

| Method | Path | Auth | หน้าที่ |
|---|---|---|---|
| GET | `/` | ไม่ต้อง auth | ดู event ทั้งหมด |
| GET | `/:id` | ไม่ต้อง auth | ดูรายละเอียด event พร้อม checkpoints |
| GET | `/:id/leaderboard` | ไม่ต้อง auth | ดู leaderboard ของ event |

ข้อสังเกต

- `leaderboard` จัดอันดับจากจำนวน checkpoint ที่ scan ใน event
- จากนั้นแนบข้อมูล runner เช่น display name, picture URL, total points
- ยังไม่เห็น LIFF หรือ dashboard page ที่เรียก leaderboard ในโค้ดปัจจุบัน

### 11.4 Album API

Base path

```text
/api/album
```

| Method | Path | Auth | หน้าที่ |
|---|---|---|---|
| GET | `/event/:eventId/public` | ไม่ต้อง auth | ดูรูป public ของ event |
| GET | `/event/:eventId/mine` | LINE token | ดูรูปส่วนตัวของ runner |

## 12. Data Model Summary

### 12.1 Runner

ใช้เก็บข้อมูลนักวิ่งที่ผูกกับ LINE

| Field | ความหมาย |
|---|---|
| `id` | primary key |
| `lineUserId` | LINE user ID, unique |
| `displayName` | ชื่อจาก LINE profile |
| `pictureUrl` | รูป profile จาก LINE |
| `registeredDistance` | ระยะวิ่ง เช่น `5K`, `10K`, `21K` |
| `bibNumber` | หมายเลข bib, unique |
| `totalPoints` | คะแนนรวม |
| `createdAt` | เวลาสร้าง |
| `updatedAt` | เวลาแก้ไขล่าสุด |

Relation

- มีหลาย `CheckpointLog`
- มีหลาย `EventPhoto`

### 12.2 RunEvent

ใช้เก็บข้อมูลงานวิ่ง

| Field | ความหมาย |
|---|---|
| `id` | primary key |
| `name` | ชื่องาน |
| `description` | รายละเอียดงาน |
| `startDate` | วันเริ่มงาน |
| `endDate` | วันจบงาน |
| `status` | `upcoming`, `active`, `finished` |
| `createdAt` | เวลาสร้าง |

Relation

- มีหลาย `Checkpoint`
- มีหลาย `EventPhoto`

### 12.3 Checkpoint

ใช้เก็บจุด checkpoint ใน event

| Field | ความหมาย |
|---|---|
| `id` | primary key |
| `eventId` | event ที่ checkpoint สังกัด |
| `name` | ชื่อ checkpoint |
| `order` | ลำดับ checkpoint |
| `latitude` | latitude ถ้ามี |
| `longitude` | longitude ถ้ามี |

Relation

- อยู่ภายใต้ `RunEvent`
- มีหลาย `CheckpointLog`

### 12.4 CheckpointLog

ใช้เก็บประวัติการ scan checkpoint

| Field | ความหมาย |
|---|---|
| `id` | primary key |
| `runnerId` | runner ที่ scan |
| `checkpointId` | checkpoint ที่ถูก scan |
| `eventId` | event ที่เกี่ยวข้อง |
| `scannedAt` | เวลาที่ scan |

Constraint สำคัญ

```text
@@unique([runnerId, checkpointId])
```

หมายความว่า runner คนเดียวกัน scan checkpoint เดิมได้ครั้งเดียว

### 12.5 EventPhoto

ใช้เก็บรูปภาพของ event หรือรูปเฉพาะ runner

| Field | ความหมาย |
|---|---|
| `id` | primary key |
| `eventId` | event ที่รูปสังกัด |
| `runnerId` | runner เจ้าของรูป ถ้าเป็น null คือรูปกลาง |
| `url` | URL รูป |
| `thumbnailUrl` | URL thumbnail |
| `isPublic` | เป็นรูป public หรือไม่ |
| `uploadedAt` | เวลา upload |

## 13. End-to-End Scenario ตัวอย่าง

### Scenario: นักวิ่งเข้าร่วมงานและเก็บ checkpoint

1. ก่อนวันงาน ทีมงานสร้าง event และ checkpoints ใน database
2. ทีมงาน generate QR code สำหรับแต่ละ checkpoint โดยให้ link ไปที่ LIFF:

```text
/scan?checkpointId=<CHECKPOINT_ID>&eventId=<EVENT_ID>
```

3. นักวิ่งเพิ่ม LINE OA เป็นเพื่อน
4. Bot สร้าง `Runner` จาก LINE profile
5. นักวิ่งเปิด profile ผ่าน LIFF
6. LIFF แสดงข้อมูลนักวิ่งและคะแนนเริ่มต้น
7. ระหว่างงาน นักวิ่งไปถึง checkpoint
8. นักวิ่ง scan QR code
9. LIFF ส่ง scan request ไป API
10. API บันทึก `CheckpointLog`
11. API เพิ่มคะแนน 100 คะแนน
12. API ส่ง push message แจ้งผลเข้า LINE
13. LIFF แสดงผลว่าสแกนสำเร็จ
14. นักวิ่งกลับมาดู profile เพื่อดูคะแนนรวม
15. หลังงาน นักวิ่งเปิด album เพื่อดูรูปงานหรือรูปของตัวเอง

## 14. จุดที่ทำงานแล้วจากโค้ดปัจจุบัน

รายการนี้คือสิ่งที่มี implementation แล้วใน repo ปัจจุบัน

- LINE webhook server
- verify LINE webhook signature แบบ manual
- handle follow event
- upsert runner จาก LINE profile
- welcome message หลัง follow
- handle text message เฉพาะ `help` และ `ช่วยเหลือ`
- handle postback action `profile` แบบ basic
- LIFF init
- LIFF profile page
- LIFF scan checkpoint page
- LIFF album page
- LIFF event info page
- API verify LINE access token
- API ดู profile ตัวเอง
- API ดู checkpoint logs ของตัวเอง
- API แก้ไข registered distance
- API scan checkpoint
- API ป้องกัน scan checkpoint ซ้ำ
- API เพิ่มคะแนนหลัง scan
- API push Flex Message หลัง scan สำเร็จ
- API ดู event ทั้งหมด
- API ดู event detail พร้อม checkpoints
- API leaderboard
- API ดู public album
- API ดู private album ของ runner
- Prisma schema สำหรับ runner, event, checkpoint, checkpoint log, photo

## 15. จุดที่ยังเป็น TODO หรือยังไม่สมบูรณ์

รายการนี้คือสิ่งที่โค้ดปัจจุบันยังไม่ได้ implement ครบ

- Dashboard ยังไม่มี auth
- Dashboard overview ยังใช้ mock data
- Dashboard runners ยังไม่เชื่อม API จริง
- ยังไม่มี admin API สำหรับ list runners
- ยังไม่มี UI สำหรับแก้ไข registered distance
- ยังไม่มี UI สำหรับแสดง checkpoint history ใน profile
- ยังไม่มี UI สำหรับแสดง rewards
- ยังไม่มี flow สร้าง event จาก dashboard
- ยังไม่มี flow สร้าง checkpoint จาก dashboard
- ยังไม่มี QR code generation ใน dashboard
- ยังไม่มี API upload รูป
- ยังไม่มี dashboard album management จริง
- ยังไม่มี Rich Menu configuration ใน repo
- Postback `profile` ยัง reply text เท่านั้น ไม่ได้เปิด LIFF
- Endpoint scan ยังควร validate เพิ่มว่า checkpoint อยู่ใน event ที่ส่งมาจริง
- ยังไม่มี rate limit หรือ queue handling สำหรับ webhook spike แม้ README กล่าวถึง scale path

## 16. Recommended Next Steps

ถ้าจะพัฒนาต่อให้เป็นระบบพร้อมใช้งานจริง ควรทำตามลำดับนี้

1. เพิ่ม seed หรือ admin script สำหรับสร้าง `RunEvent` และ `Checkpoint`
2. เพิ่ม admin authentication สำหรับ dashboard
3. เพิ่ม admin API สำหรับ dashboard:
   - list runners
   - event stats
   - checkpoint stats
   - create/update event
   - create/update checkpoint
4. เพิ่ม QR code generation ใน dashboard
5. เชื่อม dashboard overview กับ API จริง
6. เชื่อม dashboard runners กับ API จริง
7. เพิ่ม profile checkpoint history ใน LIFF
8. เพิ่ม registration/edit profile UI สำหรับเลือก `5K`, `10K`, `21K`
9. เพิ่ม upload และจัดการ album
10. เพิ่ม validation ใน scan endpoint ว่า checkpoint ตรงกับ event
11. เพิ่ม test สำหรับ critical flows:
    - follow event creates runner
    - scan checkpoint success
    - duplicate scan returns 409
    - runner profile requires valid LINE token
    - album mine returns only owner photos

## 17. สรุป

HamsterRun ปัจจุบันมี core flow ฝั่งนักวิ่งที่ค่อนข้างชัดแล้ว โดยเฉพาะการผูกผู้ใช้กับ LINE, การเปิด LIFF profile, การสแกน checkpoint, การเพิ่มคะแนน และการดู album

ส่วนที่ยังเป็น MVP skeleton คือ dashboard และ admin/backoffice flow ซึ่งจำเป็นต้องเติม API, authentication, data management และ QR generation ก่อนนำไปใช้จัดงานจริง

