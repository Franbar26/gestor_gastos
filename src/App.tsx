import { Navigate, Route, Routes } from 'react-router-dom'
import { useStore } from './store'
import { Layout } from './components/Layout'
import { Login } from './pages/Login'
import { Dashboard } from './pages/Dashboard'
import { History } from './pages/History'
import { Compare } from './pages/Compare'
import { Settings } from './pages/Settings'
import { Pending } from './pages/Pending'

function Protected({ children }: { children: React.ReactNode }) {
  const { session } = useStore()
  if (!session?.unlocked) return <Navigate to="/login" replace />
  return <>{children}</>
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route
        path="/"
        element={
          <Protected>
            <Layout />
          </Protected>
        }
      >
        <Route index element={<Dashboard />} />
        <Route path="pendientes" element={<Pending />} />
        <Route path="historial" element={<History />} />
        <Route path="comparar" element={<Compare />} />
        <Route path="ajustes" element={<Settings />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
