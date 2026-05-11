import { useEffect, useState } from 'react'
import { Routes, Route } from 'react-router-dom'
import liff from '@line/liff'
import ProfilePage from './pages/ProfilePage.tsx'
import ScanPage from './pages/ScanPage.tsx'
import AlbumPage from './pages/AlbumPage.tsx'
import EventInfoPage from './pages/EventInfoPage.tsx'
import LoadingScreen from './components/LoadingScreen.tsx'

export default function App() {
  const [ready, setReady] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    // initialize LIFF — ต้องทำก่อนเรียก liff.* API ทุกตัว
    liff
      .init({ liffId: import.meta.env.VITE_LIFF_ID })
      .then(() => setReady(true))
      .catch((err) => setError(err.message))
  }, [])

  if (error) return <div className="p-4 text-red-500">LIFF Error: {error}</div>
  if (!ready) return <LoadingScreen />

  return (
    <Routes>
      {/* Runner Profile — หน้าหลักของ LIFF */}
      <Route path="/" element={<ProfilePage />} />
      {/* QR Scan result — เปิดหลังสแกน QR Checkpoint */}
      <Route path="/scan" element={<ScanPage />} />
      {/* Event Album */}
      <Route path="/album" element={<AlbumPage />} />
      {/* Event Info / Race Guide */}
      <Route path="/event/:eventId" element={<EventInfoPage />} />
    </Routes>
  )
}
