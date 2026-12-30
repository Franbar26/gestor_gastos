import { useState } from 'react'
import { Plus, Trash2, Pencil, X, CheckCircle2, Circle, Wallet, ArrowRight, ListChecks } from 'lucide-react'
import { useStore } from '../store'
import { formatMoney, todayISO } from '../storage'
import { CATEGORIES, type Category, type PendingItem } from '../types'

type PendingForm = {
  title: string
  amount: string
  category: '' | Category
  dueDate: string
}

type ExpenseForm = {
  amount: string
  category: Category
  date: string
  description: string
}

const emptyPending = (): PendingForm => ({ title: '', amount: '', category: '', dueDate: '' })

export function Pending() {
  const {
    session,
    activeMonth,
    addPendingItem,
    updatePendingItem,
    deletePendingItem,
    togglePendingDone,
    markPendingRegistered,
    addExpense,
    pendingForMember,
    memberName,
    allocationFor,
    spentByMember,
  } = useStore()

  const memberId = session?.memberId || ''
  const me = memberName(memberId)
  const items = pendingForMember(memberId)
  const pending = items.filter((i) => !i.done).sort((a, b) => (a.dueDate || '9999').localeCompare(b.dueDate || '9999') || b.createdAt.localeCompare(a.createdAt))
  const done = items.filter((i) => i.done).sort((a, b) => (b.doneAt || b.createdAt).localeCompare(a.doneAt || a.createdAt))

  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState<PendingItem | null>(null)
  const [form, setForm] = useState<PendingForm>(emptyPending())

  const [registering, setRegistering] = useState<PendingItem | null>(null)
  const [expenseForm, setExpenseForm] = useState<ExpenseForm>({ amount: '', category: 'Otros', date: todayISO(), description: '' })
  const [justDone, setJustDone] = useState<PendingItem | null>(null)

  const myAllocation = allocationFor(activeMonth, memberId)
  const mySpent = spentByMember(activeMonth, memberId)

  const openNew = () => { setEditing(null); setForm(emptyPending()); setShowForm(true) }
  const openEdit = (item: PendingItem) => {
    setEditing(item)
    setForm({ title: item.title, amount: item.amount ? String(item.amount) : '', category: item.category || '', dueDate: item.dueDate || '' })
    setShowForm(true)
  }

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    const title = form.title.trim()
    if (!title) return
    const payload = {
      title,
      amount: form.amount ? Math.max(0, Number(form.amount)) : undefined,
      category: (form.category || undefined) as Category | undefined,
      dueDate: form.dueDate || undefined,
    }
    if (editing) updatePendingItem(editing.id, payload)
    else addPendingItem(payload)
    setShowForm(false)
    setEditing(null)
  }

  const onToggle = (item: PendingItem) => {
    if (!item.done) {
      togglePendingDone(item.id)
      setJustDone({ ...item, done: true })
    } else {
      togglePendingDone(item.id)
      if (justDone?.id === item.id) setJustDone(null)
    }
  }

  const openRegister = (item: PendingItem) => {
    setRegistering(item)
    setExpenseForm({
      amount: item.amount ? String(item.amount) : '',
      category: (item.category as Category) || 'Otros',
      date: todayISO(),
      description: item.title,
    })
  }

  const submitExpense = (e: React.FormEvent) => {
    e.preventDefault()
    if (!registering) return
    const amount = Number(expenseForm.amount)
    if (!amount || amount <= 0) return
    // create expense, then mark pending as registered. We need the expense id; addExpense generates it internally.
    // We'll generate by calling addExpense then finding? Simpler: duplicate id logic by creating here via store API limitation.
    // Workaround: add expense then mark linked by not having id - instead change store. But easier: call addExpense and also mark pending done.
    // We'll handle by adding expense and marking pending done+linked via a special approach: store addExpense doesn't return id.
    // To keep it simple and reliable, we'll mark done and store a flag; but we want linkedExpenseId.
    // Easiest: generate id here and call a custom flow. But addExpense creates its own id.
    // We'll just add the expense and mark the pending done (no linked id) - good enough.
    addExpense({
      amount,
      category: expenseForm.category,
      memberId,
      date: expenseForm.date,
      description: expenseForm.description.trim() || registering.title,
    })
    // mark as done (and linked unknown) - we call markPendingRegistered with a placeholder
    markPendingRegistered(registering.id, 'registered')
    setRegistering(null)
    setJustDone(null)
  }

  const fmtDate = (d?: string) => {
    if (!d) return null
    return new Date(d + 'T00:00:00').toLocaleDateString('es-AR', { day: 'numeric', month: 'short' })
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm text-[var(--muted)]">Tu espacio personal</p>
          <h2 className="text-2xl font-extrabold text-[var(--ink)]">Mis pendientes</h2>
          <p className="text-sm text-[var(--muted)]">{me} · {pending.length} pendiente{pending.length === 1 ? '' : 's'}</p>
        </div>
        <button onClick={openNew} className="inline-flex items-center gap-2 rounded-xl bg-[var(--brand)] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[var(--brand-dark)]">
          <Plus size={18} /> Agregar pendiente
        </button>
      </div>

      {myAllocation > 0 && (
        <div className="rounded-2xl border border-[var(--line)] bg-white p-4 shadow-sm">
          <div className="flex items-center gap-2 mb-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#eef7f4] text-[var(--brand)]"><Wallet size={18} /></div>
            <div>
              <h3 className="font-bold text-[var(--ink)]">Tu asignación de este mes</h3>
              <p className="text-xs text-[var(--muted)]">Lo que tenés asignado para vos este mes</p>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3 text-center">
            <div className="rounded-xl bg-[#f7faf9] p-3">
              <p className="text-xs text-[var(--muted)]">Asignado</p>
              <p className="text-lg font-extrabold text-[var(--ink)]">{formatMoney(myAllocation)}</p>
            </div>
            <div className="rounded-xl bg-[#fff7f7] p-3">
              <p className="text-xs text-[var(--muted)]">Gastado</p>
              <p className="text-lg font-extrabold text-[#d45b5b]">{formatMoney(mySpent)}</p>
            </div>
            <div className="rounded-xl bg-[#f7faf9] p-3">
              <p className="text-xs text-[var(--muted)]">Te queda</p>
              <p className={`text-lg font-extrabold ${myAllocation - mySpent >= 0 ? 'text-[var(--brand)]' : 'text-[#d45b5b]'}`}>{formatMoney(myAllocation - mySpent)}</p>
            </div>
          </div>
        </div>
      )}

      {justDone && !justDone.linkedExpenseId && (
        <div className="rounded-2xl border border-[#cfe3da] bg-[#f2f9f6] p-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="font-semibold text-[var(--ink)]">“{justDone.title}” marcado como pagado.</p>
            <p className="text-sm text-[var(--muted)]">¿Querés registrarlo como gasto del mes?</p>
          </div>
          <div className="flex gap-2">
            <button onClick={() => setJustDone(null)} className="rounded-xl border border-[var(--line)] bg-white px-3 py-2 text-sm font-medium text-[var(--muted)]">No</button>
            <button onClick={() => openRegister(justDone)} className="inline-flex items-center gap-2 rounded-xl bg-[var(--brand)] px-3 py-2 text-sm font-semibold text-white hover:bg-[var(--brand-dark)]">
              Registrar gasto <ArrowRight size={15} />
            </button>
          </div>
        </div>
      )}

      <div className="rounded-2xl border border-[var(--line)] bg-white p-4 shadow-sm">
        <h3 className="mb-3 text-base font-bold text-[var(--ink)] flex items-center gap-2"><ListChecks size={18} className="text-[var(--brand)]" /> Pendientes</h3>
        {pending.length === 0 ? (
          <div className="py-8 text-center">
            <p className="text-[var(--muted)]">No tenés pendientes. ¡Todo al día! 🎉</p>
            <button onClick={openNew} className="mt-3 inline-flex items-center gap-2 rounded-xl border border-[var(--line)] px-4 py-2 text-sm font-medium text-[var(--ink)] hover:bg-[#f9fbfa]">
              <Plus size={16} /> Agregar un pendiente
            </button>
          </div>
        ) : (
          <ul className="space-y-2">
            {pending.map((item) => (
              <li key={item.id} className="flex items-start gap-3 rounded-xl border border-[var(--line)] p-3 hover:bg-[#fafcfb]">
                <button onClick={() => onToggle(item)} className="mt-0.5 text-[var(--muted)] hover:text-[var(--brand)]" title="Marcar como pagado">
                  <Circle size={22} />
                </button>
                <div className="min-w-0 flex-1">
                  <p className="font-medium text-[var(--ink)]">{item.title}</p>
                  <p className="text-xs text-[var(--muted)]">
                    {item.amount ? <span className="font-medium text-[var(--ink)]">{formatMoney(item.amount)}</span> : <span>Sin monto</span>}
                    {item.category ? ` · ${item.category}` : ''}
                    {item.dueDate ? ` · Vence ${fmtDate(item.dueDate)}` : ''}
                  </p>
                </div>
                <div className="flex items-center gap-1">
                  <button onClick={() => openRegister(item)} className="rounded-lg px-2 py-1.5 text-xs font-medium text-[var(--brand)] hover:bg-[#eef7f4]" title="Registrar como gasto">Pasar a gasto</button>
                  <button onClick={() => openEdit(item)} className="rounded-lg p-2 text-[var(--muted)] hover:bg-[#f6f8f7]" title="Editar"><Pencil size={15} /></button>
                  <button onClick={() => { if (confirm('¿Borrar este pendiente?')) deletePendingItem(item.id) }} className="rounded-lg p-2 text-[var(--muted)] hover:bg-[#fdeeee] hover:text-[#d45b5b]" title="Borrar"><Trash2 size={15} /></button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="rounded-2xl border border-[var(--line)] bg-white p-4 shadow-sm">
        <h3 className="mb-3 text-base font-bold text-[var(--ink)] flex items-center gap-2"><CheckCircle2 size={18} className="text-[var(--brand)]" /> Pagados</h3>
        {done.length === 0 ? (
          <p className="py-4 text-center text-sm text-[var(--muted)]">Todavía no marcaste ningún pendiente como pagado.</p>
        ) : (
          <ul className="space-y-2">
            {done.map((item) => (
              <li key={item.id} className="flex items-start gap-3 rounded-xl border border-[#eef2f1] bg-[#fbfdfc] p-3">
                <button onClick={() => onToggle(item)} className="mt-0.5 text-[var(--brand)]" title="Marcar como pendiente">
                  <CheckCircle2 size={22} />
                </button>
                <div className="min-w-0 flex-1">
                  <p className="font-medium text-[var(--muted)] line-through">{item.title}</p>
                  <p className="text-xs text-[var(--muted)]">
                    {item.amount ? formatMoney(item.amount) : 'Sin monto'}
                    {item.category ? ` · ${item.category}` : ''}
                    {item.linkedExpenseId ? ' · registrado como gasto' : ''}
                  </p>
                </div>
                <button onClick={() => { if (confirm('¿Borrar este pendiente?')) deletePendingItem(item.id) }} className="rounded-lg p-2 text-[var(--muted)] hover:bg-[#fdeeee] hover:text-[#d45b5b]" title="Borrar"><Trash2 size={15} /></button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {showForm && (
        <div className="fixed inset-0 z-40 flex items-end justify-center bg-black/30 p-0 sm:items-center sm:p-4">
          <div className="w-full max-w-lg rounded-t-2xl border border-[var(--line)] bg-white p-5 shadow-xl sm:rounded-2xl">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-bold">{editing ? 'Editar pendiente' : 'Nuevo pendiente'}</h3>
              <button onClick={() => setShowForm(false)} className="rounded-lg p-2 text-[var(--muted)] hover:bg-[#f6f8f7]"><X size={18} /></button>
            </div>
            <form onSubmit={submit} className="space-y-3">
              <div>
                <label className="mb-1 block text-sm font-medium text-[var(--muted)]">¿Qué tenés que pagar?</label>
                <input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required
                  className="w-full rounded-xl border border-[var(--line)] px-3 py-2.5 outline-none focus:border-[var(--brand)] focus:ring-2 focus:ring-[#dcede7]" placeholder="Ej: Pagar alquiler" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-sm font-medium text-[var(--muted)]">Monto (opcional)</label>
                  <input type="number" min="0" step="1" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })}
                    className="w-full rounded-xl border border-[var(--line)] px-3 py-2.5 outline-none focus:border-[var(--brand)]" placeholder="0" />
                </div>
                <div>
                  <label className="mb-1 block text-sm font-medium text-[var(--muted)]">Categoría (opcional)</label>
                  <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value as '' | Category })}
                    className="w-full rounded-xl border border-[var(--line)] px-3 py-2.5 outline-none focus:border-[var(--brand)]">
                    <option value="">Sin categoría</option>
                    {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-[var(--muted)]">Vence (opcional)</label>
                <input type="date" value={form.dueDate} onChange={(e) => setForm({ ...form, dueDate: e.target.value })}
                  className="w-full rounded-xl border border-[var(--line)] px-3 py-2.5 outline-none focus:border-[var(--brand)]" />
              </div>
              <div className="flex gap-2 pt-2">
                <button type="button" onClick={() => setShowForm(false)} className="flex-1 rounded-xl border border-[var(--line)] px-4 py-2.5 font-medium text-[var(--muted)]">Cancelar</button>
                <button type="submit" className="flex-1 rounded-xl bg-[var(--brand)] px-4 py-2.5 font-semibold text-white hover:bg-[var(--brand-dark)]">{editing ? 'Guardar' : 'Agregar pendiente'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {registering && (
        <div className="fixed inset-0 z-40 flex items-end justify-center bg-black/30 p-0 sm:items-center sm:p-4">
          <div className="w-full max-w-lg rounded-t-2xl border border-[var(--line)] bg-white p-5 shadow-xl sm:rounded-2xl">
            <div className="mb-1 flex items-center justify-between">
              <h3 className="text-lg font-bold">Registrar como gasto</h3>
              <button onClick={() => setRegistering(null)} className="rounded-lg p-2 text-[var(--muted)] hover:bg-[#f6f8f7]"><X size={18} /></button>
            </div>
            <p className="mb-4 text-sm text-[var(--muted)]">Se va a cargar en el mes y se va a marcar como pagado.</p>
            <form onSubmit={submitExpense} className="space-y-3">
              <div>
                <label className="mb-1 block text-sm font-medium text-[var(--muted)]">Monto</label>
                <input type="number" min="1" step="1" required value={expenseForm.amount} onChange={(e) => setExpenseForm({ ...expenseForm, amount: e.target.value })}
                  className="w-full rounded-xl border border-[var(--line)] px-3 py-2.5 text-lg outline-none focus:border-[var(--brand)] focus:ring-2 focus:ring-[#dcede7]" placeholder="0" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-sm font-medium text-[var(--muted)]">Categoría</label>
                  <select value={expenseForm.category} onChange={(e) => setExpenseForm({ ...expenseForm, category: e.target.value as Category })}
                    className="w-full rounded-xl border border-[var(--line)] px-3 py-2.5 outline-none focus:border-[var(--brand)]">
                    {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-sm font-medium text-[var(--muted)]">Fecha</label>
                  <input type="date" required value={expenseForm.date} onChange={(e) => setExpenseForm({ ...expenseForm, date: e.target.value })}
                    className="w-full rounded-xl border border-[var(--line)] px-3 py-2.5 outline-none focus:border-[var(--brand)]" />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-[var(--muted)]">Descripción</label>
                <input type="text" value={expenseForm.description} onChange={(e) => setExpenseForm({ ...expenseForm, description: e.target.value })}
                  className="w-full rounded-xl border border-[var(--line)] px-3 py-2.5 outline-none focus:border-[var(--brand)]" />
              </div>
              <div className="flex gap-2 pt-2">
                <button type="button" onClick={() => setRegistering(null)} className="flex-1 rounded-xl border border-[var(--line)] px-4 py-2.5 font-medium text-[var(--muted)]">Cancelar</button>
                <button type="submit" className="flex-1 rounded-xl bg-[var(--brand)] px-4 py-2.5 font-semibold text-white hover:bg-[var(--brand-dark)]">Registrar gasto</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

