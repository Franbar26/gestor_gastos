import { useMemo, useState } from 'react'
import { Plus, Pencil, Trash2, Wallet, TrendingDown, PiggyBank, X, Users } from 'lucide-react'
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts'
import { useStore } from '../store'
import { formatMoney, monthLabel, todayISO } from '../storage'
import { CATEGORIES, CATEGORY_COLORS, type Category, type Expense } from '../types'

function StatCard({ label, value, icon: Icon, tone }: { label: string; value: string; icon: any; tone: string }) {
  return (
    <div className="rounded-2xl border border-[var(--line)] bg-white p-4 shadow-sm">
      <div className="mb-2 flex items-center justify-between">
        <span className="text-sm text-[var(--muted)]">{label}</span>
        <span className={`flex h-9 w-9 items-center justify-center rounded-xl ${tone}`}>
          <Icon size={18} />
        </span>
      </div>
      <p className="text-2xl font-extrabold tracking-tight text-[var(--ink)]">{value}</p>
    </div>
  )
}

type FormState = {
  amount: string
  category: Category
  memberId: string
  date: string
  description: string
}

export function Dashboard() {
  const {
    state, session, activeMonth, setActiveMonth, monthBudget, expensesForMonth,
    memberName, memberColor, addExpense, updateExpense, deleteExpense,
    updateBudget, allMonths, allocationFor, spentByMember, familyAssigned, familySpent,
  } = useStore()
  const budget = monthBudget(activeMonth)
  const expenses = expensesForMonth(activeMonth)
  const total = expenses.reduce((s, e) => s + e.amount, 0)
  const remaining = budget.incomeTotal - total
  const pct = budget.incomeTotal > 0 ? Math.min((total / budget.incomeTotal) * 100, 100) : 0

  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState<Expense | null>(null)
  const [editingBudget, setEditingBudget] = useState(false)
  const [budgetTotal, setBudgetTotal] = useState('')
  const [allocDraft, setAllocDraft] = useState<Record<string, string>>({})

  const emptyForm = (): FormState => ({
    amount: '',
    category: 'Comida',
    memberId: session?.memberId || state.members[0]?.id || '',
    date: todayISO(),
    description: '',
  })
  const [form, setForm] = useState<FormState>(emptyForm())

  const openNew = () => { setEditing(null); setForm(emptyForm()); setShowForm(true) }
  const openEdit = (e: Expense) => {
    setEditing(e)
    setForm({ amount: String(e.amount), category: e.category, memberId: e.memberId, date: e.date, description: e.description })
    setShowForm(true)
  }

  const submit = (ev: React.FormEvent) => {
    ev.preventDefault()
    const amount = Number(form.amount)
    if (!amount || amount <= 0) return
    const payload = { amount, category: form.category, memberId: form.memberId, date: form.date, description: form.description.trim() }
    if (editing) updateExpense(editing.id, payload)
    else addExpense(payload)
    setShowForm(false)
    setEditing(null)
  }

  const openBudget = () => {
    setBudgetTotal(String(budget.incomeTotal || ''))
    const draft: Record<string, string> = {}
    for (const m of state.members) {
      const a = budget.allocations.find((x) => x.memberId === m.id)?.amount || 0
      draft[m.id] = a ? String(a) : ''
    }
    setAllocDraft(draft)
    setEditingBudget(true)
  }

  const allocSum = state.members.reduce((s, m) => s + (Number(allocDraft[m.id]) || 0), 0)
  const totalNum = Number(budgetTotal) || 0
  const familyAmount = totalNum - allocSum
  const budgetError = allocSum > totalNum ? 'La suma de asignaciones no puede superar el total.' : null

  const saveBudget = (e: React.FormEvent) => {
    e.preventDefault()
    if (budgetError) return
    const allocations = state.members.map((m) => ({ memberId: m.id, amount: Math.max(0, Number(allocDraft[m.id]) || 0) }))
    updateBudget(activeMonth, Math.max(0, totalNum), allocations)
    setEditingBudget(false)
  }

  const copyPrevMonth = () => {
    const months = [...state.budgets].sort((a, b) => a.month.localeCompare(b.month))
    const idx = months.findIndex((b) => b.month === activeMonth)
    const prev = idx > 0 ? months[idx - 1] : months.filter((b) => b.month < activeMonth).at(-1)
    if (!prev) return
    setBudgetTotal(String(prev.incomeTotal || ''))
    const draft: Record<string, string> = {}
    for (const m of state.members) {
      const a = prev.allocations.find((x) => x.memberId === m.id)?.amount || 0
      draft[m.id] = a ? String(a) : ''
    }
    setAllocDraft(draft)
  }

  const byMember = useMemo(() => {
    const map = new Map<string, number>()
    for (const e of expenses) map.set(e.memberId, (map.get(e.memberId) || 0) + e.amount)
    return state.members.map((m) => ({ name: m.name, value: map.get(m.id) || 0, color: m.color })).filter((x) => x.value > 0)
  }, [expenses, state.members])

  const byCategory = useMemo(() => {
    const map = new Map<Category, number>()
    for (const e of expenses) map.set(e.category, (map.get(e.category) || 0) + e.amount)
    return CATEGORIES.map((c) => ({ name: c, value: map.get(c) || 0, color: CATEGORY_COLORS[c] })).filter((x) => x.value > 0)
  }, [expenses])

  const months = allMonths()
  const allocatedMembers = state.members.filter((m) => allocationFor(activeMonth, m.id) > 0)
  const famAssigned = familyAssigned(activeMonth)
  const famSpent = familySpent(activeMonth)

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm text-[var(--muted)]">Resumen familiar</p>
          <h2 className="text-2xl font-extrabold text-[var(--ink)]">{monthLabel(activeMonth)}</h2>
        </div>
        <div className="flex items-center gap-2">
          <select
            value={activeMonth}
            onChange={(e) => setActiveMonth(e.target.value)}
            className="rounded-xl border border-[var(--line)] bg-white px-3 py-2.5 text-sm outline-none focus:border-[var(--brand)]"
          >
            {months.map((m) => (
              <option key={m} value={m}>{monthLabel(m)}</option>
            ))}
          </select>
          <button onClick={openNew} className="inline-flex items-center gap-2 rounded-xl bg-[var(--brand)] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[var(--brand-dark)]">
            <Plus size={18} /> <span className="hidden sm:inline">Agregar gasto</span><span className="sm:hidden">Agregar</span>
          </button>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <button onClick={openBudget} className="text-left" title="Tocar para editar el presupuesto y la distribución">
          <StatCard label="Ingreso mensual (total)" value={formatMoney(budget.incomeTotal)} icon={Wallet} tone="bg-[#eaf4f1] text-[var(--brand)]" />
        </button>
        <StatCard label="Total gastado" value={formatMoney(total)} icon={TrendingDown} tone="bg-[#fdeeee] text-[#d45b5b]" />
        <StatCard label="Disponible" value={formatMoney(remaining)} icon={PiggyBank} tone={remaining >= 0 ? 'bg-[#eaf4f1] text-[var(--brand)]' : 'bg-[#fdeeee] text-[#d45b5b]'} />
      </div>

      <div className="rounded-2xl border border-[var(--line)] bg-white p-4 shadow-sm">
        <div className="mb-2 flex items-center justify-between text-sm">
          <span className="text-[var(--muted)]">Uso del presupuesto total</span>
          <span className="font-semibold text-[var(--ink)]">{budget.incomeTotal > 0 ? `${Math.round((total / budget.incomeTotal) * 100)}%` : 'Sin definir'}</span>
        </div>
        <div className="h-3 w-full overflow-hidden rounded-full bg-[#edf2f0]">
          <div
            className={`h-full rounded-full transition-all ${total > budget.incomeTotal && budget.incomeTotal > 0 ? 'bg-[#dc5a5a]' : 'bg-[var(--brand)]'}`}
            style={{ width: `${pct}%` }}
          />
        </div>
        {budget.incomeTotal === 0 && (
          <p className="mt-2 text-sm text-[var(--muted)]">Tocá "Ingreso mensual" para definir el monto y la distribución de este mes.</p>
        )}
      </div>

      {/* Distribución del mes */}
      <div className="rounded-2xl border border-[var(--line)] bg-white p-4 shadow-sm">
        <div className="mb-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#eef7f4] text-[var(--brand)]"><Users size={18} /></div>
            <div>
              <h3 className="text-base font-bold text-[var(--ink)]">Distribución del mes</h3>
              <p className="text-xs text-[var(--muted)]">Familiar y monto individual por persona</p>
            </div>
          </div>
          <button onClick={openBudget} className="rounded-lg border border-[var(--line)] px-3 py-1.5 text-xs font-medium text-[var(--muted)] hover:bg-[#f9fbfa]">Editar</button>
        </div>
        <div className="space-y-3">
          <div className="rounded-xl bg-[#f7faf9] p-3">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="font-semibold text-[var(--ink)]">Monto familiar</p>
                <p className="text-xs text-[var(--muted)]">Lo que queda para la casa (total - asignaciones)</p>
              </div>
              <div className="text-right">
                <p className="font-bold text-[var(--ink)]">{formatMoney(famAssigned)}</p>
                <p className="text-xs text-[var(--muted)]">Gastado: <span className="font-medium text-[#d45b5b]">{formatMoney(famSpent)}</span></p>
              </div>
            </div>
            <div className="mt-2 flex items-center justify-between text-xs">
              <span className="text-[var(--muted)]">Disponible</span>
              <span className={`font-semibold ${famAssigned - famSpent >= 0 ? 'text-[var(--brand)]' : 'text-[#d45b5b]'}`}>{formatMoney(famAssigned - famSpent)}</span>
            </div>
            <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-[#e7eeec]">
              <div className={`h-full rounded-full ${famSpent > famAssigned && famAssigned > 0 ? 'bg-[#dc5a5a]' : 'bg-[var(--brand)]'}`} style={{ width: `${famAssigned > 0 ? Math.min((famSpent / famAssigned) * 100, 100) : 0}%` }} />
            </div>
          </div>

          {allocatedMembers.length === 0 ? (
            <p className="text-sm text-[var(--muted)] px-1">No hay asignaciones individuales este mes. Podés agregar una (por ejemplo para quien estudia en otra ciudad) desde <button onClick={openBudget} className="font-medium text-[var(--brand)] underline">Editar distribución</button>.</p>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              {allocatedMembers.map((m) => {
                const assigned = allocationFor(activeMonth, m.id)
                const spent = spentByMember(activeMonth, m.id)
                const left = assigned - spent
                return (
                  <div key={m.id} className="rounded-xl border border-[var(--line)] p-3">
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-semibold text-[var(--ink)] flex items-center gap-2">
                        <span className="inline-block h-2.5 w-2.5 rounded-full" style={{ backgroundColor: m.color }} />
                        {m.name}
                      </p>
                      <span className="text-xs text-[var(--muted)]">Individual</span>
                    </div>
                    <div className="mt-2 grid grid-cols-3 gap-2 text-center text-xs">
                      <div><p className="text-[var(--muted)]">Asignado</p><p className="font-semibold text-[var(--ink)]">{formatMoney(assigned)}</p></div>
                      <div><p className="text-[var(--muted)]">Gastó</p><p className="font-semibold text-[#d45b5b]">{formatMoney(spent)}</p></div>
                      <div><p className="text-[var(--muted)]">Le queda</p><p className={`font-semibold ${left >= 0 ? 'text-[var(--brand)]' : 'text-[#d45b5b]'}`}>{formatMoney(left)}</p></div>
                    </div>
                    <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#eef2f1]">
                      <div className={`h-full rounded-full ${spent > assigned ? 'bg-[#dc5a5a]' : 'bg-[var(--brand)]'}`} style={{ width: `${assigned > 0 ? Math.min((spent / assigned) * 100, 100) : 0}%` }} />
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-2xl border border-[var(--line)] bg-white p-4 shadow-sm">
          <h3 className="mb-3 text-base font-bold text-[var(--ink)]">¿Quién gastó este mes?</h3>
          {byMember.length === 0 ? (
            <p className="py-8 text-center text-sm text-[var(--muted)]">Todavía no hay gastos cargados.</p>
          ) : (
            <div className="flex flex-col items-center gap-4 sm:flex-row">
              <div className="h-48 w-48">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={byMember} dataKey="value" nameKey="name" innerRadius={45} outerRadius={75} paddingAngle={3}>
                      {byMember.map((entry) => <Cell key={entry.name} fill={entry.color} />)}
                    </Pie>
                    <Tooltip formatter={(v) => formatMoney(Number(v ?? 0))} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <ul className="w-full flex-1 space-y-2">
                {byMember.map((m) => (
                  <li key={m.name} className="flex items-center justify-between text-sm">
                    <span className="flex items-center gap-2">
                      <span className="inline-block h-2.5 w-2.5 rounded-full" style={{ backgroundColor: m.color }} />
                      <span className="text-[var(--ink)]">{m.name}</span>
                    </span>
                    <span className="font-semibold">{formatMoney(m.value)}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-[var(--line)] bg-white p-4 shadow-sm">
          <h3 className="mb-3 text-base font-bold text-[var(--ink)]">Gastos por categoría</h3>
          {byCategory.length === 0 ? (
            <p className="py-8 text-center text-sm text-[var(--muted)]">Sin datos este mes.</p>
          ) : (
            <ul className="space-y-2.5">
              {byCategory.map((c) => {
                const max = Math.max(...byCategory.map((x) => x.value), 1)
                return (
                  <li key={c.name}>
                    <div className="mb-1 flex items-center justify-between text-sm">
                      <span className="flex items-center gap-2">
                        <span className="inline-block h-2.5 w-2.5 rounded-full" style={{ backgroundColor: c.color }} />
                        {c.name}
                      </span>
                      <span className="font-medium">{formatMoney(c.value)}</span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-[#f0f4f3]">
                      <div className="h-2 rounded-full" style={{ width: `${(c.value / max) * 100}%`, backgroundColor: c.color }} />
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
        </div>
      </div>

      <div className="rounded-2xl border border-[var(--line)] bg-white p-4 shadow-sm">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-base font-bold text-[var(--ink)]">Movimientos del mes</h3>
          <span className="text-sm text-[var(--muted)]">{expenses.length} {expenses.length === 1 ? 'gasto' : 'gastos'}</span>
        </div>
        {expenses.length === 0 ? (
          <div className="py-10 text-center">
            <p className="text-[var(--muted)]">No hay gastos cargados este mes.</p>
            <button onClick={openNew} className="mt-3 inline-flex items-center gap-2 rounded-xl bg-[var(--brand)] px-4 py-2 text-sm font-semibold text-white hover:bg-[var(--brand-dark)]">
              <Plus size={16} /> Agregar el primero
            </button>
          </div>
        ) : (
          <ul className="divide-y divide-[var(--line)]">
            {expenses.map((e) => (
              <li key={e.id} className="flex items-center gap-3 py-3">
                <span className="mt-0.5 inline-block h-10 w-1.5 rounded-full" style={{ backgroundColor: CATEGORY_COLORS[e.category] }} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <p className="truncate font-medium text-[var(--ink)]">{e.description || e.category}</p>
                    <span className="hidden rounded-full bg-[#f3f6f5] px-2 py-0.5 text-[11px] text-[var(--muted)] sm:inline">{e.category}</span>
                  </div>
                  <p className="text-xs text-[var(--muted)]">
                    <span style={{ color: memberColor(e.memberId) }} className="font-medium">{memberName(e.memberId)}</span>
                    {' · '}{new Date(e.date + 'T00:00:00').toLocaleDateString('es-AR', { day: 'numeric', month: 'short' })}
                  </p>
                </div>
                <p className="font-semibold text-[var(--ink)]">{formatMoney(e.amount)}</p>
                <div className="flex items-center gap-1">
                  <button onClick={() => openEdit(e)} className="rounded-lg p-2 text-[var(--muted)] hover:bg-[#f6f8f7] hover:text-[var(--ink)]" title="Editar"><Pencil size={16} /></button>
                  <button onClick={() => { if (confirm('¿Borrar este gasto?')) deleteExpense(e.id) }} className="rounded-lg p-2 text-[var(--muted)] hover:bg-[#fdeeee] hover:text-[#d45b5b]" title="Borrar"><Trash2 size={16} /></button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      {showForm && (
        <div className="fixed inset-0 z-40 flex items-end justify-center bg-black/30 p-0 sm:items-center sm:p-4">
          <div className="w-full max-w-lg rounded-t-2xl border border-[var(--line)] bg-white p-5 shadow-xl sm:rounded-2xl">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-bold">{editing ? 'Editar gasto' : 'Nuevo gasto'}</h3>
              <button onClick={() => setShowForm(false)} className="rounded-lg p-2 text-[var(--muted)] hover:bg-[#f6f8f7]"><X size={18} /></button>
            </div>
            <form onSubmit={submit} className="space-y-3">
              <div>
                <label className="mb-1 block text-sm font-medium text-[var(--muted)]">Monto</label>
                <input type="number" min="1" step="1" required value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })}
                  className="w-full rounded-xl border border-[var(--line)] px-3 py-2.5 text-lg outline-none focus:border-[var(--brand)] focus:ring-2 focus:ring-[#dcede7]" placeholder="0" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-sm font-medium text-[var(--muted)]">Categoría</label>
                  <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value as Category })}
                    className="w-full rounded-xl border border-[var(--line)] px-3 py-2.5 outline-none focus:border-[var(--brand)]">
                    {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-sm font-medium text-[var(--muted)]">Quién gastó</label>
                  <select value={form.memberId} onChange={(e) => setForm({ ...form, memberId: e.target.value })}
                    className="w-full rounded-xl border border-[var(--line)] px-3 py-2.5 outline-none focus:border-[var(--brand)]">
                    {state.members.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-sm font-medium text-[var(--muted)]">Fecha</label>
                  <input type="date" required value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })}
                    className="w-full rounded-xl border border-[var(--line)] px-3 py-2.5 outline-none focus:border-[var(--brand)]" />
                </div>
                <div>
                  <label className="mb-1 block text-sm font-medium text-[var(--muted)]">Descripción (opcional)</label>
                  <input type="text" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })}
                    className="w-full rounded-xl border border-[var(--line)] px-3 py-2.5 outline-none focus:border-[var(--brand)]" placeholder="Ej: Supermercado" />
                </div>
              </div>
              <div className="flex gap-2 pt-2">
                <button type="button" onClick={() => setShowForm(false)} className="flex-1 rounded-xl border border-[var(--line)] px-4 py-2.5 font-medium text-[var(--muted)] hover:bg-[#f9fbfa]">Cancelar</button>
                <button type="submit" className="flex-1 rounded-xl bg-[var(--brand)] px-4 py-2.5 font-semibold text-white hover:bg-[var(--brand-dark)]">{editing ? 'Guardar cambios' : 'Agregar gasto'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {editingBudget && (
        <div className="fixed inset-0 z-40 flex items-end justify-center bg-black/30 p-0 sm:items-center sm:p-4">
          <div className="w-full max-w-lg rounded-t-2xl border border-[var(--line)] bg-white p-5 shadow-xl sm:rounded-2xl max-h-[90vh] overflow-y-auto">
            <div className="mb-1 flex items-center justify-between">
              <h3 className="text-lg font-bold">Presupuesto y distribución</h3>
              <button onClick={() => setEditingBudget(false)} className="rounded-lg p-2 text-[var(--muted)] hover:bg-[#f6f8f7]"><X size={18} /></button>
            </div>
            <p className="mb-4 text-sm text-[var(--muted)]">{monthLabel(activeMonth)} · definí el total y cuánto le corresponde a cada uno.</p>
            <form onSubmit={saveBudget} className="space-y-4">
              <div>
                <label className="mb-1 block text-sm font-medium text-[var(--muted)]">Ingreso mensual total</label>
                <input type="number" min="0" step="1" value={budgetTotal} onChange={(e) => setBudgetTotal(e.target.value)}
                  className="w-full rounded-xl border border-[var(--line)] px-3 py-2.5 text-lg outline-none focus:border-[var(--brand)] focus:ring-2 focus:ring-[#dcede7]" placeholder="Ej: 1000000" />
              </div>
              <div>
                <div className="mb-2 flex items-center justify-between gap-2">
                  <label className="block text-sm font-medium text-[var(--muted)]">Asignación individual por persona</label>
                  <button type="button" onClick={copyPrevMonth} className="text-xs font-medium text-[var(--brand)] hover:underline">Copiar mes anterior</button>
                </div>
                <p className="mb-3 text-xs text-[var(--muted)]">Para quien estudia en otra ciudad (o quien necesite un monto propio). Dejalo en 0 si no aplica.</p>
                <div className="space-y-2">
                  {state.members.map((m) => (
                    <div key={m.id} className="flex items-center gap-3">
                      <span className="inline-block h-2.5 w-2.5 rounded-full flex-shrink-0" style={{ backgroundColor: m.color }} />
                      <span className="flex-1 text-sm text-[var(--ink)]">{m.name}</span>
                      <input type="number" min="0" step="1" value={allocDraft[m.id] ?? ''} onChange={(e) => setAllocDraft({ ...allocDraft, [m.id]: e.target.value })}
                        className="w-36 rounded-xl border border-[var(--line)] px-3 py-2 text-sm outline-none focus:border-[var(--brand)]" placeholder="0" />
                    </div>
                  ))}
                </div>
              </div>

              <div className={`rounded-xl p-3 text-sm ${budgetError ? 'bg-[#fdeaea] text-[#b84a4a]' : 'bg-[#f3f8f6] text-[var(--ink)]'}`}>
                <div className="flex justify-between"><span>Total</span><span className="font-semibold">{formatMoney(totalNum)}</span></div>
                <div className="flex justify-between"><span>Suma asignaciones individuales</span><span className="font-semibold">-{formatMoney(allocSum)}</span></div>
                <div className="mt-1 flex justify-between border-t border-black/10 pt-1 font-semibold">
                  <span>Monto familiar (resto)</span>
                  <span className={familyAmount < 0 ? 'text-[#b84a4a]' : 'text-[var(--brand)]'}>{formatMoney(familyAmount)}</span>
                </div>
                {budgetError && <p className="mt-2 text-xs">{budgetError}</p>}
              </div>

              <div className="flex gap-2 pt-1">
                <button type="button" onClick={() => setEditingBudget(false)} className="flex-1 rounded-xl border border-[var(--line)] px-4 py-2.5 font-medium text-[var(--muted)]">Cancelar</button>
                <button type="submit" disabled={!!budgetError} className="flex-1 rounded-xl bg-[var(--brand)] px-4 py-2.5 font-semibold text-white hover:bg-[var(--brand-dark)] disabled:opacity-50">Guardar distribución</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
