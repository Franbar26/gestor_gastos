import { useMemo, useState } from 'react'
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
  LineChart,
  Line,
} from 'recharts'
import { useStore } from '../store'
import { formatMoney, monthLabel, shortMonthLabel } from '../storage'
import { CATEGORIES, CATEGORY_COLORS } from '../types'

const RANGES = [
  { label: 'Últimos 3 meses', value: 3 },
  { label: 'Últimos 6 meses', value: 6 },
  { label: 'Últimos 12 meses', value: 12 },
]

export function Compare() {
  const { state, allMonths, expensesForMonth, monthBudget } = useStore()
  const [range, setRange] = useState(6)
  const months = allMonths().slice(0, range).reverse() // chronological

  const chartData = useMemo(() => {
    return months.map((m) => {
      const row: Record<string, string | number> = { month: shortMonthLabel(m), monthFull: m }
      const expenses = expensesForMonth(m)
      for (const c of CATEGORIES) {
        row[c] = expenses.filter((e) => e.category === c).reduce((s, e) => s + e.amount, 0)
      }
      row._total = expenses.reduce((s, e) => s + e.amount, 0)
      return row
    })
  }, [months, expensesForMonth])

  const totals = useMemo(() => {
    return months.map((m) => {
      const expenses = expensesForMonth(m)
      const total = expenses.reduce((s, e) => s + e.amount, 0)
      const income = monthBudget(m).incomeTotal
      return { month: shortMonthLabel(m), total, income }
    })
  }, [months, expensesForMonth, monthBudget])

  // Only show categories that have any data in range
  const activeCategories = useMemo(() => {
    return CATEGORIES.filter((c) => chartData.some((row) => (row[c] as number) > 0))
  }, [chartData])

  const tableRows = useMemo(() => {
    return CATEGORIES.map((c) => {
      const values = months.map((m) => expensesForMonth(m).filter((e) => e.category === c).reduce((s, e) => s + e.amount, 0))
      const total = values.reduce((a, b) => a + b, 0)
      return { category: c, values, total }
    }).filter((r) => r.total > 0)
  }, [months, expensesForMonth])

  const hasData = state.expenses.length > 0

  const moneyTooltip = (value: unknown, name: unknown) => [formatMoney(Number(value ?? 0)), String(name ?? '')] as [string, string]

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm text-[var(--muted)]">Evolución de gastos</p>
          <h2 className="text-2xl font-extrabold text-[var(--ink)]">Comparación por mes</h2>
        </div>
        <select
          value={range}
          onChange={(e) => setRange(Number(e.target.value))}
          className="rounded-xl border border-[var(--line)] bg-white px-3 py-2.5 text-sm outline-none focus:border-[var(--brand)]"
        >
          {RANGES.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}
        </select>
      </div>

      {!hasData ? (
        <div className="rounded-2xl border border-[var(--line)] bg-white p-10 text-center text-[var(--muted)]">
          Cargá algunos gastos para ver las comparaciones.
        </div>
      ) : (
        <>
          <div className="rounded-2xl border border-[var(--line)] bg-white p-4 shadow-sm">
            <h3 className="mb-1 text-base font-bold text-[var(--ink)]">Categorías a lo largo de los meses</h3>
            <p className="mb-4 text-sm text-[var(--muted)]">Cuánto se gastó en cada categoría por mes.</p>
            {activeCategories.length === 0 ? (
              <p className="py-10 text-center text-sm text-[var(--muted)]">Sin datos en este período.</p>
            ) : (
              <div className="h-80 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData} margin={{ top: 5, right: 10, left: 0, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#edf1ef" />
                    <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                    <YAxis tick={{ fontSize: 12 }} tickFormatter={(v) => v >= 1000 ? `${Math.round(v / 1000)}k` : String(v)} />
                    <Tooltip formatter={moneyTooltip} labelFormatter={(label, payload) => {
                      const p = payload?.[0]?.payload as { monthFull?: string } | undefined
                      return p?.monthFull ? monthLabel(p.monthFull) : String(label)
                    }} />
                    <Legend wrapperStyle={{ fontSize: '12px' }} />
                    {activeCategories.map((c) => (
                      <Bar key={c} dataKey={c} name={c} fill={CATEGORY_COLORS[c]} radius={[4, 4, 0, 0]} />
                    ))}
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-[var(--line)] bg-white p-4 shadow-sm">
            <h3 className="mb-1 text-base font-bold text-[var(--ink)]">Total gastado por mes</h3>
            <p className="mb-4 text-sm text-[var(--muted)]">Comparado con el ingreso mensual.</p>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={totals} margin={{ top: 5, right: 10, left: 0, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#edf1ef" />
                  <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} tickFormatter={(v) => v >= 1000 ? `${Math.round(v / 1000)}k` : String(v)} />
                  <Tooltip formatter={moneyTooltip} />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                  <Line type="monotone" dataKey="income" name="Ingreso" stroke="#2f7d66" strokeWidth={2} dot={{ r: 3 }} />
                  <Line type="monotone" dataKey="total" name="Gastado" stroke="#e07a5f" strokeWidth={2} dot={{ r: 3 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="rounded-2xl border border-[var(--line)] bg-white p-4 shadow-sm">
            <h3 className="mb-4 text-base font-bold text-[var(--ink)]">Tabla comparativa (por categoría)</h3>
            {tableRows.length === 0 ? (
              <p className="py-6 text-center text-sm text-[var(--muted)]">Sin datos.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[520px] text-sm">
                  <thead>
                    <tr className="border-b border-[var(--line)] text-left text-[var(--muted)]">
                      <th className="py-2 pr-3 font-medium">Categoría</th>
                      {months.map((m) => (
                        <th key={m} className="py-2 pr-3 font-medium whitespace-nowrap">{shortMonthLabel(m)}</th>
                      ))}
                      <th className="py-2 font-medium">Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {tableRows.map((r) => (
                      <tr key={r.category} className="border-b border-[#f0f4f3]">
                        <td className="py-2.5 pr-3">
                          <span className="inline-flex items-center gap-2">
                            <span className="inline-block h-2.5 w-2.5 rounded-full" style={{ backgroundColor: CATEGORY_COLORS[r.category] }} />
                            {r.category}
                          </span>
                        </td>
                        {r.values.map((v, i) => (
                          <td key={i} className={`py-2.5 pr-3 ${v === 0 ? 'text-[#c0c8c6]' : 'text-[var(--ink)]'}`}>
                            {v === 0 ? '-' : formatMoney(v)}
                          </td>
                        ))}
                        <td className="py-2.5 font-semibold">{formatMoney(r.total)}</td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr className="font-semibold text-[var(--ink)]">
                      <td className="py-2.5 pr-3">Total</td>
                      {months.map((m) => {
                        const t = expensesForMonth(m).reduce((s, e) => s + e.amount, 0)
                        return <td key={m} className="py-2.5 pr-3">{t ? formatMoney(t) : '-'}</td>
                      })}
                      <td className="py-2.5">{formatMoney(tableRows.reduce((s, r) => s + r.total, 0))}</td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  )
}
