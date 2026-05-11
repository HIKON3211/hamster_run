import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import type { RunEvent, Checkpoint } from '@hamster-run/types'

// ─── Event Info Page ──────────────────────────────────────────────────────────
// Race Guide: แผนที่เส้นทาง, จุดบริการน้ำ, ตารางเวลา
export default function EventInfoPage() {
  const { eventId } = useParams<{ eventId: string }>()
  const [event, setEvent] = useState<(RunEvent & { checkpoints: Checkpoint[] }) | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch(`${import.meta.env.VITE_API_URL}/api/events/${eventId}`)
      .then((r) => r.json())
      .then((json) => { setEvent(json.data); setLoading(false) })
  }, [eventId])

  if (loading) return <div className="p-4 text-center">กำลังโหลด...</div>
  if (!event)  return <div className="p-4 text-red-500">ไม่พบข้อมูลงาน</div>

  return (
    <div className="min-h-screen bg-gray-50 p-4">
      <h1 className="text-2xl font-bold mb-1">{event.name}</h1>
      <p className="text-gray-500 text-sm mb-4">{event.description}</p>

      {/* Checkpoints list */}
      <h2 className="font-semibold text-lg mb-3">จุดเช็คพอยต์</h2>
      <div className="space-y-2">
        {event.checkpoints.map((cp) => (
          <div key={cp.id} className="bg-white rounded-xl p-3 shadow-sm flex items-center gap-3">
            <span className="w-8 h-8 rounded-full bg-orange-100 text-orange-500 flex items-center justify-center font-bold text-sm">
              {cp.order}
            </span>
            <span className="font-medium">{cp.name}</span>
          </div>
        ))}
      </div>
    </div>
  )
}
