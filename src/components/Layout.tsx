import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { Home, History, BarChart3, Settings, LogOut, Wallet, ListChecks, RefreshCw } from 'lucide-react'
import { useStore } from '../store'

const navItems = [
  { to: '/', label: 'Inicio', icon: Home },
  { to: '/pendientes', label: 'Mis pendientes', icon: ListChecks },
  { to: '/historial', label: 'Historial', icon: History },
  { to: '/comparar', label: 'Comparar', icon: BarChart3 },
  { to: '/ajustes', label: 'Ajustes', icon: Settings },
]


export function Layout() {
  const { state, session, logout, memberName, loading, error, refresh } = useStore()
  const navigate = useNavigate()
  const who = session ? memberName(session.memberId) : ''

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-[var(--bg)] flex items-center justify-center">
        <div className="text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--brand)] text-white">
            <Wallet size={26} />
          </div>
          <p className="text-[var(--muted)]">Cargando datos...</p>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="min-h-screen bg-[var(--bg)] flex items-center justify-center px-4">
        <div className="max-w-md w-full rounded-2xl border border-[var(--line)] bg-white p-6 text-center shadow-sm">
          <p className="text-lg font-bold text-[var(--ink)] mb-2">No se pudo conectar</p>
          <p className="text-sm text-[var(--muted)] mb-4">{error}</p>
          <button onClick={() => void refresh()} className="inline-flex items-center gap-2 rounded-xl bg-[var(--brand)] px-4 py-2.5 text-sm font-semibold text-white">
            <RefreshCw size={16} /> Reintentar
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--ink)]">
      <header className="sticky top-0 z-20 border-b border-[var(--line)] bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--brand)] text-white">
              <Wallet size={20} />
            </div>
            <div>
              <p className="text-sm text-[var(--muted)]">{state.familyName}</p>
              <h1 className="text-lg font-bold leading-tight">Gastos en familia</h1>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <span className="hidden text-sm text-[var(--muted)] sm:inline">Hola, <span className="font-semibold text-[var(--ink)]">{who}</span></span>
            <button
              onClick={handleLogout}
              className="inline-flex items-center gap-2 rounded-lg border border-[var(--line)] px-3 py-2 text-sm text-[var(--muted)] hover:bg-[#f9fbfa] hover:text-[var(--ink)]"
              title="Salir"
            >
              <LogOut size={16} />
              <span className="hidden sm:inline">Salir</span>
            </button>
          </div>
        </div>
        <nav className="mx-auto hidden max-w-6xl gap-1 px-4 pb-2 sm:flex">
          {navItems.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              className={({ isActive }) =>
                `inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                  isActive ? 'bg-[#eaf4f1] text-[var(--brand-dark)]' : 'text-[var(--muted)] hover:bg-[#f6f8f7] hover:text-[var(--ink)]'
                }`
              }
            >
              <Icon size={16} />
              {label}
            </NavLink>
          ))}
        </nav>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-5 pb-24 sm:pb-8">
        <Outlet />
      </main>

      <nav className="fixed bottom-0 left-0 right-0 z-20 border-t border-[var(--line)] bg-white/95 backdrop-blur sm:hidden">
        <div className="mx-auto grid max-w-lg grid-cols-5">
          {navItems.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              className={({ isActive }) =>
                `flex flex-col items-center gap-1 py-2.5 text-[10px] font-medium ${
                  isActive ? 'text-[var(--brand)]' : 'text-[var(--muted)]'
                }`
              }
            >
              <Icon size={20} />
              <span className="truncate max-w-full px-1">{label}</span>
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  )
}

