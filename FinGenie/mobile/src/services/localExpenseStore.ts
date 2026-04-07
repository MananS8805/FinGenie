import * as SQLite from 'expo-sqlite'

// NOTE: Schema uses plain SQLite features so it is directly portable to Flutter (sqflite).

export type LocalExpense = {
  id: string
  user_id: string
  amount: number
  category: string
  merchant?: string
  date: string
  source: string
  notes?: string
  created_at: string
}

export type LocalBudget = {
  id: string
  user_id: string
  category: string
  monthly_limit: number
  created_at: string
}

type LocalDbShape = {
  expenses: LocalExpense[]
  budgets: LocalBudget[]
}

const DB_NAME = 'fingenie_local.db'
let dbPromise: Promise<SQLite.SQLiteDatabase> | null = null

async function getDb(): Promise<SQLite.SQLiteDatabase> {
  if (!dbPromise) {
    dbPromise = (async () => {
      const db = await SQLite.openDatabaseAsync(DB_NAME)
      await db.execAsync(`
        PRAGMA journal_mode = WAL;

        CREATE TABLE IF NOT EXISTS expenses (
          id TEXT PRIMARY KEY NOT NULL,
          user_id TEXT NOT NULL,
          amount REAL NOT NULL,
          category TEXT NOT NULL,
          merchant TEXT,
          date TEXT NOT NULL,
          source TEXT NOT NULL,
          notes TEXT,
          created_at TEXT NOT NULL
        );

        CREATE INDEX IF NOT EXISTS idx_expenses_user_date
        ON expenses (user_id, date DESC);

        CREATE TABLE IF NOT EXISTS budgets (
          id TEXT PRIMARY KEY NOT NULL,
          user_id TEXT NOT NULL,
          category TEXT NOT NULL,
          monthly_limit REAL NOT NULL,
          created_at TEXT NOT NULL,
          UNIQUE(user_id, category)
        );

        CREATE INDEX IF NOT EXISTS idx_budgets_user
        ON budgets (user_id);
      `)
      return db
    })()
  }

  return dbPromise
}

function makeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 10)
  return `${prefix}_${Date.now()}_${rand}`
}

function inferCategory(input: { merchant?: string; notes?: string }): string {
  const text = `${input.merchant ?? ''} ${input.notes ?? ''}`.toLowerCase()

  if (/uber|ola|metro|fuel|petrol|diesel|taxi|bus|train/.test(text)) return 'Transport'
  if (/swiggy|zomato|restaurant|cafe|food|lunch|dinner|breakfast/.test(text)) return 'Food'
  if (/amazon|flipkart|myntra|shopping|mall/.test(text)) return 'Shopping'
  if (/movie|netflix|spotify|game|concert|entertain/.test(text)) return 'Entertainment'
  if (/hospital|pharmacy|doctor|medicine|health/.test(text)) return 'Health'
  if (/rent|landlord|house/.test(text)) return 'Rent'
  if (/electricity|water|internet|wifi|bill|utility/.test(text)) return 'Utilities'
  if (/school|college|course|book|education/.test(text)) return 'Education'
  if (/loan|emi|bank|finance|insurance|investment/.test(text)) return 'Finance'

  return 'Other'
}

async function readDb(userId: string): Promise<LocalDbShape> {
  const db = await getDb()

  const expenses = await db.getAllAsync<LocalExpense>(
    `SELECT id, user_id, amount, category, merchant, date, source, notes, created_at
     FROM expenses
     WHERE user_id = ?
     ORDER BY date DESC`,
    [userId]
  )

  const budgets = await db.getAllAsync<LocalBudget>(
    `SELECT id, user_id, category, monthly_limit, created_at
     FROM budgets
     WHERE user_id = ?`,
    [userId]
  )

  return {
    expenses: expenses.map((e) => ({ ...e, amount: Number(e.amount) })),
    budgets: budgets.map((b) => ({ ...b, monthly_limit: Number(b.monthly_limit) })),
  }
}

function startOfCurrentMonthIso(): string {
  const now = new Date()
  const first = new Date(now.getFullYear(), now.getMonth(), 1)
  return first.toISOString()
}

export const localExpenseStore = {
  async getExpenses(userId: string): Promise<LocalExpense[]> {
    const db = await readDb(userId)
    return [...db.expenses].sort((a, b) => b.date.localeCompare(a.date))
  },

  async createExpense(
    userId: string,
    data: { amount: number; category?: string; merchant?: string; notes?: string; source?: string; date?: string }
  ): Promise<LocalExpense> {
    const db = await getDb()
    const nowIso = new Date().toISOString()

    const category = data.category?.trim() || inferCategory({ merchant: data.merchant, notes: data.notes })

    const expense: LocalExpense = {
      id: makeId('exp'),
      user_id: userId,
      amount: Number(data.amount),
      category,
      merchant: data.merchant,
      date: data.date ?? nowIso,
      source: data.source ?? 'manual',
      notes: data.notes,
      created_at: nowIso,
    }

    await db.runAsync(
      `INSERT INTO expenses (id, user_id, amount, category, merchant, date, source, notes, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        expense.id,
        expense.user_id,
        expense.amount,
        expense.category,
        expense.merchant ?? null,
        expense.date,
        expense.source,
        expense.notes ?? null,
        expense.created_at,
      ]
    )

    return expense
  },

  async deleteExpense(userId: string, expenseId: string): Promise<{ message: string }> {
    const db = await getDb()
    await db.runAsync(`DELETE FROM expenses WHERE id = ? AND user_id = ?`, [expenseId, userId])
    return { message: 'Expense deleted successfully' }
  },

  async getSummary(userId: string): Promise<{ total: number; by_category: Record<string, number>; count: number }> {
    const db = await readDb(userId)
    const total = db.expenses.reduce((sum, e) => sum + e.amount, 0)
    const byCategory: Record<string, number> = {}

    for (const e of db.expenses) {
      byCategory[e.category] = (byCategory[e.category] ?? 0) + e.amount
    }

    return {
      total: Number(total.toFixed(2)),
      by_category: Object.fromEntries(
        Object.entries(byCategory).map(([k, v]) => [k, Number(v.toFixed(2))])
      ),
      count: db.expenses.length,
    }
  },

  async getBudgets(userId: string): Promise<LocalBudget[]> {
    const db = await readDb(userId)
    return db.budgets
  },

  async createBudget(
    userId: string,
    data: { category: string; monthly_limit: number }
  ): Promise<LocalBudget> {
    const db = await getDb()
    const nowIso = new Date().toISOString()

    const budget: LocalBudget = {
      id: makeId('bud'),
      user_id: userId,
      category: data.category,
      monthly_limit: Number(data.monthly_limit),
      created_at: nowIso,
    }

    await db.runAsync(
      `INSERT INTO budgets (id, user_id, category, monthly_limit, created_at)
       VALUES (?, ?, ?, ?, ?)
       ON CONFLICT(user_id, category)
       DO UPDATE SET monthly_limit = excluded.monthly_limit`,
      [budget.id, budget.user_id, budget.category, budget.monthly_limit, budget.created_at]
    )

    const saved = await db.getFirstAsync<LocalBudget>(
      `SELECT id, user_id, category, monthly_limit, created_at
       FROM budgets
       WHERE user_id = ? AND category = ?`,
      [userId, data.category]
    )

    if (saved) {
      return { ...saved, monthly_limit: Number(saved.monthly_limit) }
    }

    return budget
  },

  async getBudgetStatus(userId: string): Promise<
    Array<{
      category: string
      monthly_limit: number
      spent: number
      remaining: number
      percentage_used: number
      status: 'ok' | 'warning' | 'exceeded'
    }>
  > {
    const db = await readDb(userId)
    const monthStartIso = startOfCurrentMonthIso()
    const thisMonthExpenses = db.expenses.filter((e) => e.date >= monthStartIso)

    const spending: Record<string, number> = {}
    for (const e of thisMonthExpenses) {
      spending[e.category] = (spending[e.category] ?? 0) + e.amount
    }

    return db.budgets.map((b) => {
      const spent = Number((spending[b.category] ?? 0).toFixed(2))
      const remaining = Number((b.monthly_limit - spent).toFixed(2))
      const percentage = b.monthly_limit > 0 ? Number(((spent / b.monthly_limit) * 100).toFixed(1)) : 0

      let status: 'ok' | 'warning' | 'exceeded' = 'ok'
      if (percentage >= 100) status = 'exceeded'
      else if (percentage >= 80) status = 'warning'

      return {
        category: b.category,
        monthly_limit: b.monthly_limit,
        spent,
        remaining,
        percentage_used: percentage,
        status,
      }
    })
  },
}
