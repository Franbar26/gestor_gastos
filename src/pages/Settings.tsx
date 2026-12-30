import { useState } from 'react'
import { Save, Users, KeyRound, Home } from 'lucide-react'
import { useStore } from '../store'

export function Settings() {
  const { state, updateMemberName, setPin, setFamilyName } = useStore()
  const [familyName, setFamilyNameLocal] = useState(state.familyName)
  const [names, setNames] = useState<Record<string, string>>(
    Object.fromEntries(state.members.map((m) => [m.id, m.name])),
  )
  const [pin, setPinLocal] = useState(state.pin)
  const [pin2, setPin2] = useState(state.pin)
  const [msg, setMsg] = useState('')
  const [err, setErr] = useState('')

  const flash = (m: string) => { setMsg(m); setErr(''); setTimeout(() => setMsg(''), 2500) }
  const fail = (m: string) => { setErr(m); setMsg('') }

  const saveFamily = (e: React.FormEvent) => {
    e.preventDefault()
    if (!familyName.trim()) return fail('El nombre de la familia no puede estar vacío.')
    setFamilyName(familyName.trim())
    flash('Nombre de la familia guardado.')
  }

  const saveMembers = (e: React.FormEvent) => {
    e.preventDefault()
    for (const m of state.members) {
      const v = (names[m.id] || '').trim()
      if (!v) return fail('Todos los integrantes deben tener un nombre.')
      updateMemberName(m.id, v)
    }
    flash('Nombres guardados.')
  }

  const savePin = (e: React.FormEvent) => {
    e.preventDefault()
    if (pin.trim().length < 4) return fail('El código debe tener al menos 4 caracteres.')
    if (pin !== pin2) return fail('Los códigos no coinciden.')
    setPin(pin.trim())
    flash('Código familiar actualizado.')
  }

  return (
    <div className="space-y-6">
      <div>
        <p className="text-sm text-[var(--muted)]">Personalizá el espacio familiar</p>
        <h2 className="text-2xl font-extrabold text-[var(--ink)]">Ajustes</h2>
      </div>

      {msg && <div className="rounded-xl bg-[#eaf4f1] px-4 py-3 text-sm font-medium text-[var(--brand-dark)]">{msg}</div>}
      {err && <div className="rounded-xl bg-[#fdeaea] px-4 py-3 text-sm text-[#b84a4a]">{err}</div>}

      <form onSubmit={saveFamily} className="rounded-2xl border border-[var(--line)] bg-white p-5 shadow-sm">
        <div className="mb-4 flex items-center gap-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#eef7f4] text-[var(--brand)]"><Home size={18} /></div>
          <div>
            <h3 className="font-bold text-[var(--ink)]">Familia</h3>
            <p className="text-xs text-[var(--muted)]">Nombre que aparece en la app.</p>
          </div>
        </div>
        <label className="mb-1 block text-sm font-medium text-[var(--muted)]">Nombre de la familia</label>
        <input value={familyName} onChange={(e) => setFamilyNameLocal(e.target.value)}
          className="mb-4 w-full rounded-xl border border-[var(--line)] px-3 py-2.5 outline-none focus:border-[var(--brand)] focus:ring-2 focus:ring-[#dcede7]" />
        <button type="submit" className="inline-flex items-center gap-2 rounded-xl bg-[var(--brand)] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[var(--brand-dark)]">
          <Save size={16} /> Guardar
        </button>
      </form>

      <form onSubmit={saveMembers} className="rounded-2xl border border-[var(--line)] bg-white p-5 shadow-sm">
        <div className="mb-4 flex items-center gap-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#eef7f4] text-[var(--brand)]"><Users size={18} /></div>
          <div>
            <h3 className="font-bold text-[var(--ink)]">Integrantes</h3>
            <p className="text-xs text-[var(--muted)]">Los 5 integrantes que pueden cargar gastos.</p>
          </div>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          {state.members.map((m) => (
            <label key={m.id} className="block">
              <span className="mb-1 flex items-center gap-2 text-sm font-medium text-[var(--muted)]">
                <span className="inline-block h-2.5 w-2.5 rounded-full" style={{ backgroundColor: m.color }} />
                Integrante
              </span>
              <input
                value={names[m.id] ?? ''}
                onChange={(e) => setNames({ ...names, [m.id]: e.target.value })}
                className="w-full rounded-xl border border-[var(--line)] px-3 py-2.5 outline-none focus:border-[var(--brand)] focus:ring-2 focus:ring-[#dcede7]"
              />
            </label>
          ))}
        </div>
        <button type="submit" className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[var(--brand)] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[var(--brand-dark)]">
          <Save size={16} /> Guardar nombres
        </button>
      </form>

      <form onSubmit={savePin} className="rounded-2xl border border-[var(--line)] bg-white p-5 shadow-sm">
        <div className="mb-4 flex items-center gap-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#eef7f4] text-[var(--brand)]"><KeyRound size={18} /></div>
          <div>
            <h3 className="font-bold text-[var(--ink)]">Código familiar</h3>
            <p className="text-xs text-[var(--muted)]">Lo usan para entrar desde cualquier dispositivo.</p>
          </div>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block">
            <span className="mb-1 block text-sm font-medium text-[var(--muted)]">Nuevo código</span>
            <input type="password" value={pin} onChange={(e) => setPinLocal(e.target.value)}
              className="w-full rounded-xl border border-[var(--line)] px-3 py-2.5 outline-none focus:border-[var(--brand)] focus:ring-2 focus:ring-[#dcede7]" />
          </label>
          <label className="block">
            <span className="mb-1 block text-sm font-medium text-[var(--muted)]">Repetir código</span>
            <input type="password" value={pin2} onChange={(e) => setPin2(e.target.value)}
              className="w-full rounded-xl border border-[var(--line)] px-3 py-2.5 outline-none focus:border-[var(--brand)] focus:ring-2 focus:ring-[#dcede7]" />
          </label>
        </div>
        <button type="submit" className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[var(--brand)] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[var(--brand-dark)]">
          <Save size={16} /> Guardar código
        </button>
      </form>

      <div className="rounded-2xl border border-[#f0e0c8] bg-[#fffaf2] p-5 text-sm text-[#7a5a2a]">
        <p className="font-semibold mb-1">Nota sobre los datos</p>
        <p>Esta versión guarda los datos en este dispositivo (navegador). Para que todos vean lo mismo desde distintos celulares/PC, el siguiente paso es conectar una base de datos compartida (por ejemplo Supabase) — la estructura de la app ya está lista para eso.</p>
      </div>
    </div>
  )
}
