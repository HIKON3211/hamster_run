// ─── Loading Screen ───────────────────────────────────────────────────────────
export default function LoadingScreen() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-white">
      <div className="text-center">
        <p className="text-5xl mb-4">🐹</p>
        <p className="text-gray-400 text-sm">กำลังโหลด HamsterRun...</p>
      </div>
    </div>
  )
}
