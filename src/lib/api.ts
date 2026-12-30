import { supabase } from './supabase'
import type { Category, Expense, FamilyState, Member, MonthBudget, PendingItem } from '../types'
import { currentMonth, DEFAULT_MEMBERS } from '../storage'

export interface DbFamily {
  id: string
  name: string
  pin: string
}

function mapMember(row: any): Member {
  return { id: row.id, name: row.name, color: row.color }
}

function mapBudget(row: any): MonthBudget {
  const allocations = Array.isArray(row.allocations)
    ? row.allocations.map((a: any) => ({ memberId: String(a.memberId), amount: Number(a.amount) || 0 }))
    : []
  return { month: row.month, incomeTotal: Number(row.income_total) || 0, allocations }
}

function mapExpense(row: any): Expense {
  return {
    id: row.id,
    month: row.month,
    memberId: row.member_id,
    category: row.category as Category,
    amount: Number(row.amount) || 0,
    description: row.description || '',
    date: row.date,
    createdAt: row.created_at,
  }
}

function mapPending(row: any): PendingItem {
  return {
    id: row.id,
    memberId: row.member_id,
    title: row.title,
    amount: row.amount != null ? Number(row.amount) : undefined,
    category: (row.category as Category) || undefined,
    dueDate: row.due_date || undefined,
    done: !!row.done,
    createdAt: row.created_at,
    doneAt: row.done_at || undefined,
    linkedExpenseId: row.linked_expense_id || undefined,
  }
}

export async function fetchOrCreateFamily(): Promise<DbFamily> {
  const { data, error } = await supabase.from('families').select('*').limit(1)
  if (error) throw error
  if (data && data.length > 0) {
    const f = data[0]
    return { id: f.id, name: f.name, pin: f.pin }
  }
  // bootstrap
  const { data: created, error: cErr } = await supabase
    .from('families')
    .insert({ name: 'Mi familia', pin: '1234' })
    .select()
    .single()
  if (cErr) throw cErr
  const familyId = created.id as string

  const membersRows = DEFAULT_MEMBERS.map((m) => ({
    id: m.id,
    family_id: familyId,
    name: m.name,
    color: m.color,
  }))
  const { error: mErr } = await supabase.from('members').insert(membersRows)
  if (mErr) throw mErr

  // default budget for current month
  await supabase.from('monthly_budgets').insert({
    family_id: familyId,
    month: currentMonth(),
    income_total: 0,
    allocations: [],
  })

  return { id: familyId, name: created.name, pin: created.pin }
}

export async function fetchAll(familyId: string): Promise<FamilyState & { familyId: string }> {
  const [famRes, memRes, budRes, expRes, penRes] = await Promise.all([
    supabase.from('families').select('*').eq('id', familyId).single(),
    supabase.from('members').select('*').eq('family_id', familyId).order('id'),
    supabase.from('monthly_budgets').select('*').eq('family_id', familyId),
    supabase.from('expenses').select('*').eq('family_id', familyId).order('created_at', { ascending: false }),
    supabase.from('pending_items').select('*').eq('family_id', familyId).order('created_at', { ascending: false }),
  ])
  if (famRes.error) throw famRes.error
  if (memRes.error) throw memRes.error
  if (budRes.error) throw budRes.error
  if (expRes.error) throw expRes.error
  if (penRes.error) throw penRes.error

  const members = (memRes.data || []).map(mapMember)
  // ensure we have members (safety)
  const finalMembers = members.length > 0 ? members : DEFAULT_MEMBERS

  return {
    familyId,
    familyName: famRes.data.name,
    pin: famRes.data.pin,
    members: finalMembers,
    budgets: (budRes.data || []).map(mapBudget),
    expenses: (expRes.data || []).map(mapExpense),
    pendingItems: (penRes.data || []).map(mapPending),
  }
}

export async function updateFamily(familyId: string, patch: { name?: string; pin?: string }) {
  const { error } = await supabase.from('families').update(patch).eq('id', familyId)
  if (error) throw error
}

export async function upsertMember(familyId: string, member: Member) {
  const { error } = await supabase.from('members').upsert({
    id: member.id,
    family_id: familyId,
    name: member.name,
    color: member.color,
  })
  if (error) throw error
}

export async function upsertBudget(familyId: string, budget: MonthBudget) {
  const { error } = await supabase.from('monthly_budgets').upsert(
    {
      family_id: familyId,
      month: budget.month,
      income_total: budget.incomeTotal,
      allocations: budget.allocations,
    },
    { onConflict: 'family_id,month' },
  )
  if (error) throw error
}

export async function insertExpense(familyId: string, e: Expense) {
  const { error } = await supabase.from('expenses').insert({
    id: e.id,
    family_id: familyId,
    month: e.month,
    member_id: e.memberId,
    category: e.category,
    amount: e.amount,
    description: e.description,
    date: e.date,
    created_at: e.createdAt,
  })
  if (error) throw error
}

export async function updateExpenseDb(id: string, patch: Partial<Pick<Expense, 'month' | 'memberId' | 'category' | 'amount' | 'description' | 'date'>>) {
  const row: any = {}
  if (patch.month !== undefined) row.month = patch.month
  if (patch.memberId !== undefined) row.member_id = patch.memberId
  if (patch.category !== undefined) row.category = patch.category
  if (patch.amount !== undefined) row.amount = patch.amount
  if (patch.description !== undefined) row.description = patch.description
  if (patch.date !== undefined) row.date = patch.date
  const { error } = await supabase.from('expenses').update(row).eq('id', id)
  if (error) throw error
}

export async function deleteExpenseDb(id: string) {
  const { error } = await supabase.from('expenses').delete().eq('id', id)
  if (error) throw error
}

export async function insertPending(familyId: string, p: PendingItem) {
  const { error } = await supabase.from('pending_items').insert({
    id: p.id,
    family_id: familyId,
    member_id: p.memberId,
    title: p.title,
    amount: p.amount ?? null,
    category: p.category ?? null,
    due_date: p.dueDate ?? null,
    done: p.done,
    created_at: p.createdAt,
    done_at: p.doneAt ?? null,
    linked_expense_id: p.linkedExpenseId ?? null,
  })
  if (error) throw error
}

export async function updatePendingDb(id: string, patch: Partial<Pick<PendingItem, 'title' | 'amount' | 'category' | 'dueDate' | 'done' | 'doneAt' | 'linkedExpenseId'>>) {
  const row: any = {}
  if (patch.title !== undefined) row.title = patch.title
  if (patch.amount !== undefined) row.amount = patch.amount ?? null
  if (patch.category !== undefined) row.category = patch.category ?? null
  if (patch.dueDate !== undefined) row.due_date = patch.dueDate ?? null
  if (patch.done !== undefined) row.done = patch.done
  if (patch.doneAt !== undefined) row.done_at = patch.doneAt ?? null
  if (patch.linkedExpenseId !== undefined) row.linked_expense_id = patch.linkedExpenseId ?? null
  const { error } = await supabase.from('pending_items').update(row).eq('id', id)
  if (error) throw error
}

export async function deletePendingDb(id: string) {
  const { error } = await supabase.from('pending_items').delete().eq('id', id)
  if (error) throw error
}

