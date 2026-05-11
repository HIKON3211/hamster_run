import { Routes, Route, NavLink } from 'react-router-dom'
import OverviewPage from './pages/OverviewPage.tsx'
import RunnersPage from './pages/RunnersPage.tsx'
import CheckpointsPage from './pages/CheckpointsPage.tsx'
import AlbumPage from './pages/AlbumPage.tsx'

// ─── Dashboard App ────────────────────────────────────────────────────────────
// Host-only web dashboard สำหรับดูข้อมูล / จัดการงาน
export default function App() {
  return (
    <div className="min-h-screen bg-gray-100 flex">
      {/* Sidebar */}
      <aside className="w-56 bg-white shadow-sm flex flex-col p-4 gap-1">
        <div className="mb-6">
          <p className="text-lg font-bold text-orange-500">🐹 HamsterRun</p>
          <p className="text-xs text-gray-400">Host Dashboard</p>
        </div>
        <NavItem to="/"          label="Overview" />
        <NavItem to="/runners"   label="Runners" />
        <NavItem to="/checkpoints" label="Checkpoints" />
        <NavItem to="/album"     label="Album" />
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-6 overflow-auto">
        <Routes>
          <Route path="/"            element={<OverviewPage />} />
          <Route path="/runners"     element={<RunnersPage />} />
          <Route path="/checkpoints" element={<CheckpointsPage />} />
          <Route path="/album"       element={<AlbumPage />} />
        </Routes>
      </main>
    </div>
  )
}

function NavItem({ to, label }: { to: string; label: string }) {
  return (
    <NavLink
      to={to}
      end
      className={({ isActive }) =>
        `px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
          isActive ? 'bg-orange-50 text-orange-500' : 'text-gray-600 hover:bg-gray-50'
        }`
      }
    >
      {label}
    </NavLink>
  )
}
