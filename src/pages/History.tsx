import { useMemo, useState } from 'react'
import { ChevronDown, ChevronRight, Calendar } from 'lucide-react'
import { useStore } from '../store'
import { formatMoney, monthLabel } from '../storage'
import { CATEGORY_COLORS, type Category } from '../types'

export function History() {
  const { state, allMonths, monthBudget, expensesForMonth, memberName, memberColor, familyAssigned, familySpent, spentByMember, allocationFor } = useStore()
  const months = allMonths()
  const [open, setOpen] = useState<string | null>(months[0] || null)

  const rows = useMemo(() => {
    return months.map((m) => {
      const budget = monthBudget(m)
      const expenses = expensesForMonth(m)
      const total = expenses.reduce((s, e) => s + e.amount, 0)
      return { month: m, income: budget.incomeTotal, total, remaining: budget.incomeTotal - total, expenses }
    })
  }, [months, monthBudget, expensesForMonth])

  return (
    <div className="space-y-5">
      <div>
        <p className="text-sm text-[var(--muted)]">Mes a mes</p>
        <h2 className="text-2xl font-extrabold text-[var(--ink)]">Historial</h2>
      </div>

      {rows.length === 0 ? (
        <div className="rounded-2xl border border-[var(--line)] bg-white p-10 text-center text-[var(--muted)]">
          Todavía no hay meses registrados.
        </div>
      ) : (
        <div className="space-y-3">
          {rows.map((r) => {
            const isOpen = open === r.month
            const byCategory = r.expenses.reduce<Record<string, number>>((acc, e) => {
              acc[e.category] = (acc[e.category] || 0) + e.amount
              return acc
            }, {})
            const catList = Object.entries(byCategory).sort((a, b) => b[1] - a[1]) as [Category, number][]
            const famAssigned = familyAssigned(r.month)
            const famSpent = familySpent(r.month)
            const allocatedMembers = state.members.filter((m) => allocationFor(r.month, m.id) > 0)
            return (
              <div key={r.month} className="overflow-hidden rounded-2xl border border-[var(--line)] bg-white shadow-sm">
                <button
                  onClick={() => setOpen(isOpen ? null : r.month)}
                  className="flex w-full items-center gap-3 px-4 py-4 text-left hover:bg-[#fafcfb]"
                >
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#eef7f4] text-[var(--brand)]">
                    <Calendar size={18} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="font-bold text-[var(--ink)]">{monthLabel(r.month)}</p>
                    <p className="text-xs text-[var(--muted)]">{r.expenses.length} {r.expenses.length === 1 ? 'gasto' : 'gastos'}</p>
                  </div>
                  <div className="hidden gap-6 text-sm sm:flex">
                    <div className="text-right">
                      <p className="text-[var(--muted)]">Ingreso</p>
                      <p className="font-semibold">{formatMoney(r.income)}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-[var(--muted)]">Gastado</p>
                      <p className="font-semibold text-[#d45b5b]">{formatMoney(r.total)}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-[var(--muted)]">Saldo</p>
                      <p className={`font-semibold ${r.remaining >= 0 ? 'text-[var(--brand)]' : 'text-[#d45b5b]'}`}>{formatMoney(r.remaining)}</p>
                    </div>
                  </div>
                  <div className="text-[var(--muted)]">{isOpen ? <ChevronDown size={20} /> : <ChevronRight size={20} />}</div>
                </button>

                {/* Mobile summary */}
                <div className="grid grid-cols-3 gap-2 border-t border-[var(--line)] px-4 py-3 text-center text-xs sm:hidden">
                  <div><p className="text-[var(--muted)]">Ingreso</p><p className="font-semibold">{formatMoney(r.income)}</p></div>
                  <div><p className="text-[var(--muted)]">Gastado</p><p className="font-semibold text-[#d45b5b]">{formatMoney(r.total)}</p></div>
                  <div><p className="text-[var(--muted)]">Saldo</p><p className={`font-semibold ${r.remaining >= 0 ? 'text-[var(--brand)]' : 'text-[#d45b5b]'}`}>{formatMoney(r.remaining)}</p></div>
                </div>

                {isOpen && (
                  <div className="border-t border-[var(--line)] bg-[#fbfdfc] px-4 py-4 space-y-4">
                    <div>
                      <h4 className="mb-2 text-sm font-semibold text-[var(--ink)]">Distribución del mes</h4>
                      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                        <div className="rounded-xl border border-[var(--line)] bg-white p-3 text-sm">
                          <p className="font-medium text-[var(--ink)]">Monto familiar</p>
                          <p className="text-xs text-[var(--muted)]">Asignado: {formatMoney(famAssigned)} · Gastado: <span className="text-[#d45b5b]">{formatMoney(famSpent)}</span></p>
                          <p className={`mt-1 font-semibold ${famAssigned - famSpent >= 0 ? 'text-[var(--brand)]' : 'text-[#d45b5b]'}`}>Queda: {formatMoney(famAssigned - famSpent)}</p>
                        </div>
                        {allocatedMembers.map((m) => {
                          const a = allocationFor(r.month, m.id)
                          const s = spentByMember(r.month, m.id)
                          return (
                            <div key={m.id} className="rounded-xl border border-[var(--line)] bg-white p-3 text-sm">
                              <p className="font-medium text-[var(--ink)] flex items-center gap-2"><span className="inline-block h-2 w-2 rounded-full" style={{ backgroundColor: m.color }} />{m.name}</p>
                              <p className="text-xs text-[var(--muted)]">Asignado: {formatMoney(a)} · Gastado: <span className="text-[#d45b5b]">{formatMoney(s)}</span></p>
                              <p className={`mt-1 font-semibold ${a - s >= 0 ? 'text-[var(--brand)]' : 'text-[#d45b5b]'}`}>Queda: {formatMoney(a - s)}</p>
                            </div>
                          )
                        })}
                      </div>
                    </div>

                    {r.expenses.length === 0 ? (
                      <p className="py-4 text-center text-sm text-[var(--muted)]">Sin gastos en este mes.</p>
                    ) : (
                      <div className="grid gap-4 lg:grid-cols-2">
                        <div>
                          <h4 className="mb-2 text-sm font-semibold text-[var(--ink)]">Por categoría</h4>
                          {catList.length === 0 ? (
                            <p className="text-sm text-[var(--muted)]">-</p>
                          ) : (
                            <ul className="space-y-1.5">
                              {catList.map(([cat, val]) => (
                                <li key={cat} className="flex items-center justify-between text-sm">
                                  <span className="flex items-center gap-2">
                                    <span className="inline-block h-2.5 w-2.5 rounded-full" style={{ backgroundColor: CATEGORY_COLORS[cat] }} />
                                    {cat}
                                  </span>
                                  <span className="font-medium">{formatMoney(val)}</span>
                                </li>
                              ))}
                            </ul>
                          )}
                        </div>
                        <div>
                          <h4 className="mb-2 text-sm font-semibold text-[var(--ink)]">Detalle de gastos</h4>
                          <ul className="space-y-2">
                            {r.expenses.map((e) => (
                              <li key={e.id} className="flex items-center justify-between gap-3 text-sm">
                                <div className="min-w-0">
                                  <p className="truncate text-[var(--ink)]">{e.description || e.category}</p>
                                  <p className="text-xs text-[var(--muted)]">
                                    <span style={{ color: memberColor(e.memberId) }}>{memberName(e.memberId)}</span>
                                    {' · '}{new Date(e.date + 'T00:00:00').toLocaleDateString('es-AR', { day: 'numeric', month: 'short' })}
                                    {' · '}{e.category}
                                  </p>
                                </div>
                                <span className="whitespace-nowrap font-medium">{formatMoney(e.amount)}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
