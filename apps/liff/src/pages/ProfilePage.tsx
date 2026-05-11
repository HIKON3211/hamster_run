import { useEffect, useState } from 'react'
import liff from '@line/liff'
import type { Runner } from '@hamster-run/types'

// ─── Runner Profile Page ──────────────────────────────────────────────────────
// หน้าหลักของ LIFF แสดงสถิติ / คะแนน / ประวัติ checkpoint
export default function ProfilePage() {
  const [runner, setRunner] = useState<Runner | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchProfile = async () => {
      const accessToken = liff.getAccessToken()
      const res = await fetch(`${import.meta.env.VITE_API_URL}/api/runners/me`, {
        headers: { Authorization: `Bearer ${accessToken}` },
      })
      const json = await res.json()
      setRunner(json.data)
      setLoading(false)
    }
    fetchProfile()
  }, [])

  if (loading) return <div className="p-4">กำลังโหลด...</div>
  if (!runner)  return <div className="p-4 text-red-500">ไม่พบข้อมูลนักวิ่ง</div>

  return (
    <div className="min-h-screen bg-gray-50 p-4">
      {/* Header */}
      <div className="flex items-center gap-3 mb-6">
        {runner.pictureUrl && (
          <img src={runner.pictureUrl} className="w-16 h-16 rounded-full" alt="profile" />
        )}
        <div>
          <h1 className="text-xl font-bold">{runner.displayName}</h1>
          <p className="text-gray-500">{runner.registeredDistance}</p>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-3 mb-6">
        <StatCard label="คะแนนรวม" value={runner.totalPoints.toString()} />
        <StatCard label="หมายเลขบิบ" value={runner.bibNumber ?? '-'} />
      </div>

      {/* TODO: ประวัติ checkpoint, รางวัล */}
    </div>
  )
}

function StatCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-white rounded-xl p-4 shadow-sm text-center">
      <p className="text-2xl font-bold text-orange-500">{value}</p>
      <p className="text-sm text-gray-500 mt-1">{label}</p>
    </div>
  )
}
