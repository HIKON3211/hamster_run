import { useEffect, useState } from 'react'

// ─── Overview Page ────────────────────────────────────────────────────────────
// สรุปภาพรวมงาน: จำนวน runner, checkpoint scans, สถานะงาน
export default function OverviewPage() {
  const [stats, setStats] = useState({ runners: 0, scans: 0, activeEvent: '-' })

  useEffect(() => {
    // TODO: fetch จาก /api/events และ /api/runners
    setStats({ runners: 120, scans: 430, activeEvent: 'HamsterRun 2025' })
  }, [])

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">Overview</h1>
      <div className="grid grid-cols-3 gap-4 mb-8">
        <StatCard label="Runners" value={stats.runners} color="orange" />
        <StatCard label="Checkpoint Scans" value={stats.scans} color="green" />
        <StatCard label="Active Event" value={stats.activeEvent} color="blue" />
      </div>
      {/* TODO: chart แสดง scans per checkpoint */}
    </div>
  )
}

function StatCard({ label, value, color }: { label: string; value: string | number; color: string }) {
  const colors: Record<string, string> = {
    orange: 'text-orange-500',
    green:  'text-green-500',
    blue:   'text-blue-500',
  }
  return (
    <div className="bg-white rounded-xl p-5 shadow-sm">
      <p className={`text-3xl font-bold ${colors[color]}`}>{value}</p>
      <p className="text-sm text-gray-500 mt-1">{label}</p>
    </div>
  )
}
