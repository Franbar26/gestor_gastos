import type { FamilyState, Member, MonthBudget } from './types'
import { format } from 'date-fns'
import { es } from 'date-fns/locale'

export const STORAGE_KEY = 'gestor-gastos-familia-v1'
export const SESSION_KEY = 'gestor-gastos-session-v1'

export const DEFAULT_MEMBERS: Member[] = [
  { id: 'm1', name: 'Mamá', color: '#e07a5f' },
  { id: 'm2', name: 'Papá', color: '#3d8fb8' },
  { id: 'm3', name: 'Hijo/a 1', color: '#81b29a' },
  { id: 'm4', name: 'Hijo/a 2', color: '#e3a857' },
  { id: 'm5', name: 'Hijo/a 3', color: '#7b6bb0' },
]

export function defaultState(): FamilyState {
  return {
    familyName: 'Mi familia',
    pin: '1234',
    members: DEFAULT_MEMBERS,
    budgets: [{ month: currentMonth(), incomeTotal: 0, allocations: [] }],
    expenses: [],
    pendingItems: [],
  }
}

function normalizeBudget(b: any): MonthBudget {
  // Migration: old shape { month, income }
  const incomeTotal = typeof b.incomeTotal === 'number' ? b.incomeTotal : Number(b.income ?? 0)
  const allocations = Array.isArray(b.allocations)
    ? b.allocations
        .filter((a: any) => a && typeof a.memberId === 'string')
        .map((a: any) => ({ memberId: a.memberId as string, amount: Number(a.amount) || 0 }))
    : []
  return { month: String(b.month), incomeTotal, allocations }
}

export function loadState(): FamilyState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return defaultState()
    const parsed = JSON.parse(raw) as any
    if (!parsed.members || !parsed.expenses || !parsed.budgets) return defaultState()
    const budgets = (parsed.budgets as any[]).map(normalizeBudget)
    const pendingItems = Array.isArray(parsed.pendingItems) ? parsed.pendingItems : []
    return {
      familyName: typeof parsed.familyName === 'string' ? parsed.familyName : 'Mi familia',
      pin: typeof parsed.pin === 'string' ? parsed.pin : '1234',
      members: parsed.members,
      budgets,
      expenses: parsed.expenses,
      pendingItems,
    } as FamilyState
  } catch {
    return defaultState()
  }
}

export function saveState(state: FamilyState) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
}

export function currentMonth(): string {
  return format(new Date(), 'yyyy-MM')
}

export function monthLabel(month: string): string {
  const [y, m] = month.split('-').map(Number)
  const d = new Date(y, m - 1, 1)
  const label = format(d, 'MMMM yyyy', { locale: es })
  return label.charAt(0).toUpperCase() + label.slice(1)
}

export function shortMonthLabel(month: string): string {
  const [y, m] = month.split('-').map(Number)
  const d = new Date(y, m - 1, 1)
  const label = format(d, 'MMM yy', { locale: es })
  return label.replace('.', '')
}

export function formatMoney(n: number): string {
  return n.toLocaleString('es-AR', { style: 'currency', currency: 'ARS', maximumFractionDigits: 0 })
}

export function uid(): string {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4)
}

export function todayISO(): string {
  return format(new Date(), 'yyyy-MM-dd')
}

export interface Session {
  memberId: string
  unlocked: boolean
}

export function loadSession(): Session | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY)
    if (!raw) return null
    return JSON.parse(raw) as Session
  } catch {
    return null
  }
}

export function saveSession(s: Session) {
  localStorage.setItem(SESSION_KEY, JSON.stringify(s))
}

export function clearSession() {
  localStorage.removeItem(SESSION_KEY)
}
