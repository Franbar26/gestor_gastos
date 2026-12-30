import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Wallet, KeyRound, User } from 'lucide-react'
import { useStore } from '../store'

export function Login() {
  const { state, login } = useStore()
  const [pin, setPin] = useState('')
  const [memberId, setMemberId] = useState(state.members[0]?.id ?? '')
  const [error, setError] = useState('')
  const navigate = useNavigate()

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!memberId) {
      setError('Elegí quién sos.')
      return
    }
    const ok = login(pin, memberId)
    if (!ok) {
      setError('El código familiar no es correcto. Probá de nuevo.')
      return
    }
    navigate('/')
  }

  return (
    <div className="min-h-screen bg-[var(--bg)] px-4 py-10">
      <div className="mx-auto w-full max-w-md">
        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-[var(--brand)] text-white shadow-sm">
            <Wallet size={30} />
          </div>
          <h1 className="text-2xl font-extrabold text-[var(--ink)]">Gastos en familia</h1>
          <p className="mt-2 text-[var(--muted)]">Llevemos las cuentas juntos, de forma simple.</p>
        </div>

        <form onSubmit={handleSubmit} className="rounded-2xl border border-[var(--line)] bg-white p-6 shadow-sm">
          <label className="mb-2 block text-sm font-semibold text-[var(--ink)]">
            <span className="mb-2 inline-flex items-center gap-2"><KeyRound size={16} className="text-[var(--brand)]" /> Código familiar</span>
          </label>
          <input
            type="password"
            inputMode="numeric"
            value={pin}
            onChange={(e) => { setPin(e.target.value); setError('') }}
            placeholder="Ej: 1234"
            className="mb-5 w-full rounded-xl border border-[var(--line)] px-4 py-3 text-base outline-none focus:border-[var(--brand)] focus:ring-2 focus:ring-[#dcede7]"
          />

          <p className="mb-3 flex items-center gap-2 text-sm font-semibold text-[var(--ink)]">
            <User size={16} className="text-[var(--brand)]" /> ¿Quién sos?
          </p>
          <div className="mb-5 grid grid-cols-1 gap-2 sm:grid-cols-2">
            {state.members.map((m) => (
              <button
                type="button"
                key={m.id}
                onClick={() => { setMemberId(m.id); setError('') }}
                className={`flex items-center gap-3 rounded-xl border px-3 py-3 text-left transition-all ${
                  memberId === m.id
                    ? 'border-[var(--brand)] bg-[#eef7f4] ring-2 ring-[#dcede7]'
                    : 'border-[var(--line)] bg-white hover:bg-[#fafcfb]'
                }`}
              >
                <span className="inline-block h-3.5 w-3.5 rounded-full" style={{ backgroundColor: m.color }} />
                <span className="font-medium">{m.name}</span>
              </button>
            ))}
          </div>

          {error && <p className="mb-4 rounded-lg bg-[#fdeaea] px-3 py-2 text-sm text-[#b84a4a]">{error}</p>}

          <button
            type="submit"
            className="w-full rounded-xl bg-[var(--brand)] px-4 py-3 font-semibold text-white transition-colors hover:bg-[var(--brand-dark)]"
          >
            Entrar
          </button>

          <p className="mt-4 text-center text-xs text-[var(--muted)]">
            Código inicial: <span className="font-mono">1234</span> (lo podés cambiar en Ajustes)
          </p>
        </form>
      </div>
    </div>
  )
}
