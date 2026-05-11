import { useEffect, useState } from 'react'
import type { Runner } from '@hamster-run/types'

// ─── Runners Page ─────────────────────────────────────────────────────────────
// ตาราง runner ทั้งหมด — ดูคะแนน, ระยะ, bib
export default function RunnersPage() {
  const [runners, setRunners] = useState<Runner[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    // TODO: fetch จาก /api/runners (admin endpoint)
    setRunners([])
    setLoading(false)
  }, [])

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">Runners</h1>
      {loading ? (
        <p className="text-gray-400">กำลังโหลด...</p>
      ) : (
        <div className="bg-white rounded-xl shadow-sm overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-gray-500">
              <tr>
                <th className="text-left px-4 py-3">ชื่อ</th>
                <th className="text-left px-4 py-3">ระยะ</th>
                <th className="text-left px-4 py-3">Bib</th>
                <th className="text-left px-4 py-3">คะแนน</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {runners.map((r) => (
                <tr key={r.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 flex items-center gap-2">
                    {r.pictureUrl && (
                      <img src={r.pictureUrl} className="w-7 h-7 rounded-full" alt="" />
                    )}
                    {r.displayName}
                  </td>
                  <td className="px-4 py-3">{r.registeredDistance}</td>
                  <td className="px-4 py-3">{r.bibNumber ?? '-'}</td>
                  <td className="px-4 py-3 font-semibold text-orange-500">{r.totalPoints}</td>
                </tr>
              ))}
              {runners.length === 0 && (
                <tr>
                  <td colSpan={4} className="px-4 py-8 text-center text-gray-400">
                    ยังไม่มีนักวิ่ง
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
