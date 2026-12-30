export type Category =
  | 'Comida'
  | 'Servicios'
  | 'Transporte'
  | 'Salud'
  | 'Educación'
  | 'Hogar'
  | 'Ocio'
  | 'Otros'

export const CATEGORIES: Category[] = [
  'Comida',
  'Servicios',
  'Transporte',
  'Salud',
  'Educación',
  'Hogar',
  'Ocio',
  'Otros',
]

export const CATEGORY_COLORS: Record<Category, string> = {
  Comida: '#e07a5f',
  Servicios: '#3d8fb8',
  Transporte: '#81b29a',
  Salud: '#c45b8a',
  Educación: '#7b6bb0',
  Hogar: '#e3a857',
  Ocio: '#4aa39a',
  Otros: '#8a9099',
}

export interface Member {
  id: string
  name: string
  color: string
}

export interface Expense {
  id: string
  month: string // YYYY-MM
  memberId: string
  category: Category
  amount: number
  description: string
  date: string // YYYY-MM-DD
  createdAt: string
}

export interface Allocation {
  memberId: string
  amount: number
}

export interface MonthBudget {
  month: string // YYYY-MM
  incomeTotal: number
  allocations: Allocation[]
}

export interface PendingItem {
  id: string
  memberId: string
  title: string
  amount?: number
  category?: Category
  dueDate?: string // YYYY-MM-DD
  done: boolean
  createdAt: string
  doneAt?: string
  linkedExpenseId?: string
}

export interface FamilyState {
  familyName: string
  pin: string
  members: Member[]
  budgets: MonthBudget[]
  expenses: Expense[]
  pendingItems: PendingItem[]
}
