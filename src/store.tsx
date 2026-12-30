import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import type { Allocation, Category, Expense, FamilyState, MonthBudget, PendingItem } from './types'
import { currentMonth, defaultState, loadSession, saveSession, uid, type Session } from './storage'
import {
  deleteExpenseDb,
  deletePendingDb,
  fetchAll,
  fetchOrCreateFamily,
  insertExpense,
  insertPending,
  updateExpenseDb,
  updateFamily,
  updatePendingDb,
  upsertBudget,
  upsertMember,
} from './lib/api'

interface Ctx {
  state: FamilyState
  session: Session | null
  activeMonth: string
  setActiveMonth: (m: string) => void
  login: (pin: string, memberId: string) => boolean
  logout: () => void
  updateBudget: (month: string, incomeTotal: number, allocations: Allocation[]) => void
  addExpense: (e: Omit<Expense, 'id' | 'createdAt' | 'month'> & { month?: string }) => void
  updateExpense: (id: string, patch: Partial<Omit<Expense, 'id' | 'createdAt'>>) => void
  deleteExpense: (id: string) => void
  updateMemberName: (id: string, name: string) => void
  setPin: (pin: string) => void
  setFamilyName: (name: string) => void
  ensureMonth: (month: string) => void
  monthBudget: (month: string) => MonthBudget
  expensesForMonth: (month: string) => Expense[]
  memberName: (id: string) => string
  memberColor: (id: string) => string
  allMonths: () => string[]
  addPendingItem: (p: { title: string; amount?: number; category?: Category; dueDate?: string }) => void
  updatePendingItem: (id: string, patch: Partial<Pick<PendingItem, 'title' | 'amount' | 'category' | 'dueDate'>>) => void
  deletePendingItem: (id: string) => void
  togglePendingDone: (id: string) => void
  markPendingRegistered: (id: string, expenseId: string) => void
  pendingForMember: (memberId: string) => PendingItem[]
  allocationFor: (month: string, memberId: string) => number
  spentByMember: (month: string, memberId: string) => number
  familyAssigned: (month: string) => number
  familySpent: (month: string) => number
  loading: boolean
  error: string | null
  refresh: () => Promise<void>
}

const StoreCtx = createContext<Ctx | null>(null)

function cloneAllocations(allocations: Allocation[] | undefined): Allocation[] {
  return (allocations || []).map((a) => ({ memberId: a.memberId, amount: Number(a.amount) || 0 }))
}

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<FamilyState>(() => defaultState())
  const [familyId, setFamilyId] = useState<string | null>(null)
  const [session, setSession] = useState<Session | null>(() => loadSession())
  const [activeMonth, setActiveMonth] = useState<string>(currentMonth())
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const refresh = async () => {
    try {
      setError(null)
      const fam = await fetchOrCreateFamily()
      setFamilyId(fam.id)
      const data = await fetchAll(fam.id)
      const { familyId: _fid, ...rest } = data
      const hasCurrent = rest.budgets.some((b) => b.month === currentMonth())
      let budgets = rest.budgets
      if (!hasCurrent) {
        const last = [...rest.budgets].sort((a, b) => a.month.localeCompare(b.month)).at(-1)
        const newBudget: MonthBudget = { month: currentMonth(), incomeTotal: last?.incomeTotal ?? 0, allocations: cloneAllocations(last?.allocations) }
        await upsertBudget(fam.id, newBudget)
        budgets = [...rest.budgets, newBudget]
      }
      setState({ ...rest, budgets })
    } catch (e: any) {
      console.error(e)
      setError(e?.message || 'Error al conectar con la base de datos')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void refresh()
  }, [])

  const login = (pin: string, memberId: string) => {
    if (pin.trim() !== state.pin.trim()) return false
    const s = { memberId, unlocked: true }
    setSession(s)
    saveSession(s)
    return true
  }
  const logout = () => {
    setSession(null)
    localStorage.removeItem('gestor-gastos-session-v1')
  }

  const getLastBudget = (budgets: MonthBudget[]): MonthBudget | undefined =>
    [...budgets].sort((a, b) => a.month.localeCompare(b.month)).at(-1)

  const ensureMonth = (month: string) => {
    if (!familyId) return
    const exists = state.budgets.some((b) => b.month === month)
    if (exists) return
    const last = getLastBudget(state.budgets)
    const newBudget: MonthBudget = { month, incomeTotal: last?.incomeTotal ?? 0, allocations: cloneAllocations(last?.allocations) }
    setState((prev) => (prev.budgets.some((b) => b.month === month) ? prev : { ...prev, budgets: [...prev.budgets, newBudget] }))
    void upsertBudget(familyId, newBudget).catch((e) => { console.error(e); void refresh() })
  }

  const updateBudget = (month: string, incomeTotal: number, allocations: Allocation[]) => {
    if (!familyId) return
    const clean = allocations
      .map((a) => ({ memberId: a.memberId, amount: Math.max(0, Number(a.amount) || 0) }))
      .filter((a) => a.amount > 0)
    const budget: MonthBudget = { month, incomeTotal: Math.max(0, incomeTotal), allocations: clean }
    setState((prev) => {
      const exists = prev.budgets.some((b) => b.month === month)
      const budgets = exists ? prev.budgets.map((b) => (b.month === month ? budget : b)) : [...prev.budgets, budget]
      return { ...prev, budgets }
    })
    void upsertBudget(familyId, budget).catch((e) => { console.error(e); void refresh() })
  }

  const addExpense = (e: Omit<Expense, 'id' | 'createdAt' | 'month'> & { month?: string }) => {
    if (!familyId) return
    const month = e.month || e.date.slice(0, 7)
    const expense: Expense = {
      id: uid(),
      createdAt: new Date().toISOString(),
      month,
      memberId: e.memberId,
      category: e.category,
      amount: e.amount,
      description: e.description,
      date: e.date,
    }
    const hasBudget = state.budgets.some((b) => b.month === month)
    const last = getLastBudget(state.budgets)
    const newBudget: MonthBudget | null = hasBudget ? null : { month, incomeTotal: last?.incomeTotal ?? 0, allocations: cloneAllocations(last?.allocations) }

    setState((prev) => {
      const exists = prev.budgets.some((b) => b.month === month)
      const budgets = exists || !newBudget ? prev.budgets : [...prev.budgets, newBudget]
      return { ...prev, expenses: [expense, ...prev.expenses], budgets }
    })

    void (async () => {
      try {
        if (newBudget) await upsertBudget(familyId, newBudget)
        await insertExpense(familyId, expense)
      } catch (err) { console.error(err); void refresh() }
    })()
  }

  const updateExpense = (id: string, patch: Partial<Omit<Expense, 'id' | 'createdAt'>>) => {
    const current = state.expenses.find((x) => x.id === id)
    if (!current) return
    const next: Expense = { ...current, ...patch }
    if (patch.date) next.month = patch.date.slice(0, 7)
    setState((prev) => ({ ...prev, expenses: prev.expenses.map((x) => (x.id === id ? next : x)) }))
    void updateExpenseDb(id, { month: next.month, memberId: next.memberId, category: next.category, amount: next.amount, description: next.description, date: next.date })
      .catch((e) => { console.error(e); void refresh() })
  }

  const deleteExpenseAction = (id: string) => {
    setState((prev) => ({ ...prev, expenses: prev.expenses.filter((x) => x.id !== id) }))
    void deleteExpenseDb(id).catch((e) => { console.error(e); void refresh() })
  }

  const updateMemberName = (id: string, name: string) => {
    const member = state.members.find((m) => m.id === id)
    setState((prev) => ({ ...prev, members: prev.members.map((m) => (m.id === id ? { ...m, name } : m)) }))
    if (familyId && member) void upsertMember(familyId, { ...member, name }).catch((e) => { console.error(e); void refresh() })
  }
  const setPin = (pin: string) => {
    setState((prev) => ({ ...prev, pin }))
    if (familyId) void updateFamily(familyId, { pin }).catch((e) => { console.error(e); void refresh() })
  }
  const setFamilyName = (name: string) => {
    setState((prev) => ({ ...prev, familyName: name }))
    if (familyId) void updateFamily(familyId, { name }).catch((e) => { console.error(e); void refresh() })
  }

  const monthBudget = (month: string): MonthBudget =>
    state.budgets.find((b) => b.month === month) || { month, incomeTotal: 0, allocations: [] }

  const expensesForMonth = (month: string) =>
    state.expenses
      .filter((e) => e.month === month)
      .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt))

  const memberName = (id: string) => state.members.find((m) => m.id === id)?.name || 'Alguien'
  const memberColor = (id: string) => state.members.find((m) => m.id === id)?.color || '#888'

  const allMonths = () => {
    const set = new Set<string>([currentMonth(), ...state.budgets.map((b) => b.month), ...state.expenses.map((e) => e.month)])
    return Array.from(set).sort((a, b) => b.localeCompare(a))
  }

  const addPendingItem = (p: { title: string; amount?: number; category?: Category; dueDate?: string }) => {
    if (!session || !familyId) return
    const item: PendingItem = {
      id: uid(),
      memberId: session.memberId,
      title: p.title.trim(),
      amount: p.amount && p.amount > 0 ? p.amount : undefined,
      category: p.category,
      dueDate: p.dueDate || undefined,
      done: false,
      createdAt: new Date().toISOString(),
    }
    setState((prev) => ({ ...prev, pendingItems: [item, ...(prev.pendingItems || [])] }))
    void insertPending(familyId, item).catch((e) => { console.error(e); void refresh() })
  }

  const updatePendingItem = (id: string, patch: Partial<Pick<PendingItem, 'title' | 'amount' | 'category' | 'dueDate'>>) => {
    setState((prev) => ({
      ...prev,
      pendingItems: (prev.pendingItems || []).map((it) => (it.id === id ? { ...it, ...patch } : it)),
    }))
    void updatePendingDb(id, patch).catch((e) => { console.error(e); void refresh() })
  }

  const deletePendingItem = (id: string) => {
    setState((prev) => ({ ...prev, pendingItems: (prev.pendingItems || []).filter((it) => it.id !== id) }))
    void deletePendingDb(id).catch((e) => { console.error(e); void refresh() })
  }

  const togglePendingDone = (id: string) => {
    const item = (state.pendingItems || []).find((it) => it.id === id)
    if (!item) return
    const done = !item.done
    const doneAt = done ? new Date().toISOString() : undefined
    setState((prev) => ({
      ...prev,
      pendingItems: (prev.pendingItems || []).map((it) => (it.id === id ? { ...it, done, doneAt } : it)),
    }))
    void updatePendingDb(id, { done, doneAt: (doneAt ?? null) as any }).catch((e) => { console.error(e); void refresh() })
  }

  const markPendingRegistered = (id: string, expenseId: string) => {
    const item = (state.pendingItems || []).find((it) => it.id === id)
    const doneAt = item?.doneAt || new Date().toISOString()
    setState((prev) => ({
      ...prev,
      pendingItems: (prev.pendingItems || []).map((it) =>
        it.id === id ? { ...it, done: true, doneAt, linkedExpenseId: expenseId } : it,
      ),
    }))
    void updatePendingDb(id, { done: true, doneAt, linkedExpenseId: expenseId }).catch((e) => { console.error(e); void refresh() })
  }

  const pendingForMember = (memberId: string) =>
    (state.pendingItems || []).filter((p) => p.memberId === memberId)

  const allocationFor = (month: string, memberId: string) => {
    const b = state.budgets.find((x) => x.month === month)
    return b?.allocations?.find((a) => a.memberId === memberId)?.amount || 0
  }
  const spentByMember = (month: string, memberId: string) =>
    state.expenses.filter((e) => e.month === month && e.memberId === memberId).reduce((s, e) => s + e.amount, 0)
  const familyAssigned = (month: string) => {
    const b = monthBudget(month)
    const allocated = (b.allocations || []).reduce((s, a) => s + (Number(a.amount) || 0), 0)
    return Math.max(0, b.incomeTotal - allocated)
  }
  const familySpent = (month: string) => {
    const b = monthBudget(month)
    const allocatedIds = new Set((b.allocations || []).filter((a) => a.amount > 0).map((a) => a.memberId))
    return state.expenses
      .filter((e) => e.month === month && !allocatedIds.has(e.memberId))
      .reduce((s, e) => s + e.amount, 0)
  }

  const value = useMemo<Ctx>(
    () => ({
      state, session, activeMonth, setActiveMonth, login, logout,
      updateBudget, addExpense, updateExpense, deleteExpense: deleteExpenseAction,
      updateMemberName, setPin, setFamilyName, ensureMonth,
      monthBudget, expensesForMonth, memberName, memberColor, allMonths,
      addPendingItem, updatePendingItem, deletePendingItem, togglePendingDone, markPendingRegistered, pendingForMember,
      allocationFor, spentByMember, familyAssigned, familySpent,
      loading, error, refresh,
    }),
    [state, session, activeMonth, loading, error, familyId],
  )

  return <StoreCtx.Provider value={value}>{children}</StoreCtx.Provider>
}

export function useStore() {
  const ctx = useContext(StoreCtx)
  if (!ctx) throw new Error('useStore must be used within StoreProvider')
  return ctx
}
