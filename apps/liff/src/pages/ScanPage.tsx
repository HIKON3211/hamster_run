import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import liff from '@line/liff'
import type { CheckpointScanResponse } from '@hamster-run/types'

// ─── Scan Page ────────────────────────────────────────────────────────────────
// เปิดจาก QR Code ที่ checkpoint
// URL: /scan?checkpointId=xxx&eventId=xxx
export default function ScanPage() {
  const [searchParams] = useSearchParams()
  const [result, setResult] = useState<CheckpointScanResponse | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const checkpointId = searchParams.get('checkpointId')
    const eventId = searchParams.get('eventId')

    if (!checkpointId || !eventId) {
      setError('QR Code ไม่ถูกต้อง')
      setLoading(false)
      return
    }

    const doScan = async () => {
      const accessToken = liff.getAccessToken()
      const res = await fetch(`${import.meta.env.VITE_API_URL}/api/checkpoints/scan`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({ checkpointId, eventId }),
      })
      const json = await res.json()
      if (!json.success) throw new Error(json.error)
      setResult(json.data)
      setLoading(false)
    }

    doScan().catch((err) => {
      setError(err.message)
      setLoading(false)
    })
  }, [searchParams])

  if (loading) return <div className="p-4 text-center">กำลังบันทึก...</div>

  if (error) return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <div className="text-center">
        <p className="text-4xl mb-3">⚠️</p>
        <p className="text-red-500 font-semibold">{error}</p>
      </div>
    </div>
  )

  return (
    <div className="min-h-screen flex items-center justify-center bg-green-50 p-4">
      <div className="text-center">
        <p className="text-6xl mb-4">✅</p>
        <h2 className="text-2xl font-bold mb-2">{result?.checkpoint.name}</h2>
        <p className="text-green-600 text-xl font-bold">+{result?.points} คะแนน</p>
        <p className="text-gray-500 mt-1">คะแนนรวม: {result?.totalPoints}</p>
        <button
          className="mt-6 bg-orange-500 text-white px-6 py-2 rounded-full"
          onClick={() => liff.closeWindow()}
        >
          ปิด
        </button>
      </div>
    </div>
  )
}
