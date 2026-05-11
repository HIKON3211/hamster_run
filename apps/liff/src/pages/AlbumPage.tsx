import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import liff from '@line/liff'
import type { EventPhoto } from '@hamster-run/types'

// ─── Album Page ───────────────────────────────────────────────────────────────
// แสดงรูปกลาง (public) และรูปส่วนตัว (mine) แยก tab
export default function AlbumPage() {
  const [searchParams] = useSearchParams()
  const eventId = searchParams.get('eventId') ?? ''
  const [tab, setTab] = useState<'public' | 'mine'>('public')
  const [photos, setPhotos] = useState<EventPhoto[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchPhotos = async () => {
      setLoading(true)
      const accessToken = liff.getAccessToken()
      const endpoint =
        tab === 'public'
          ? `/api/album/event/${eventId}/public`
          : `/api/album/event/${eventId}/mine`

      const res = await fetch(`${import.meta.env.VITE_API_URL}${endpoint}`, {
        headers: { Authorization: `Bearer ${accessToken}` },
      })
      const json = await res.json()
      setPhotos(json.data ?? [])
      setLoading(false)
    }
    if (eventId) fetchPhotos()
  }, [tab, eventId])

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Tab Switch */}
      <div className="flex border-b bg-white sticky top-0">
        <button
          className={`flex-1 py-3 text-sm font-semibold ${tab === 'public' ? 'text-orange-500 border-b-2 border-orange-500' : 'text-gray-400'}`}
          onClick={() => setTab('public')}
        >
          รูปงาน
        </button>
        <button
          className={`flex-1 py-3 text-sm font-semibold ${tab === 'mine' ? 'text-orange-500 border-b-2 border-orange-500' : 'text-gray-400'}`}
          onClick={() => setTab('mine')}
        >
          รูปของฉัน
        </button>
      </div>

      {/* Photo Grid */}
      {loading ? (
        <div className="p-4 text-center text-gray-400">กำลังโหลด...</div>
      ) : photos.length === 0 ? (
        <div className="p-8 text-center text-gray-400">ยังไม่มีรูปภาพ</div>
      ) : (
        <div className="grid grid-cols-3 gap-0.5 p-0.5">
          {photos.map((photo) => (
            <img
              key={photo.id}
              src={photo.thumbnailUrl ?? photo.url}
              className="aspect-square object-cover w-full"
              alt=""
            />
          ))}
        </div>
      )}
    </div>
  )
}
