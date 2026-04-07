import * as SQLite from "expo-sqlite";

import { NotificationService } from "./NotificationService";

export type LocalExpense = {
  id: string;
  user_id: string;
  amount: number;
  category: string;
  merchant?: string;
  date: string;
  source: string;
  notes?: string;
  created_at: string;
};

export type LocalBudget = {
  id: string;
  user_id: string;
  category: string;
  monthly_limit: number;
  created_at: string;
};

type LocalDbShape = {
  expenses: LocalExpense[];
  budgets: LocalBudget[];
};

const DB_NAME = "fingenie_local.db";
let dbPromise: Promise<SQLite.SQLiteDatabase> | null = null;

async function getDb(): Promise<SQLite.SQLiteDatabase> {
  if (!dbPromise) {
    dbPromise = (async () => {
      const db = await SQLite.openDatabaseAsync(DB_NAME);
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
      `);
      return db;
    })();
  }

  return dbPromise;
}

function makeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 10);
  return `${prefix}_${Date.now()}_${rand}`;
}

function inferCategory(input: { merchant?: string; notes?: string }): string {
  const text = `${input.merchant ?? ""} ${input.notes ?? ""}`.toLowerCase();

  if (/uber|ola|metro|fuel|petrol|diesel|taxi|bus|train/.test(text)) return "Transport";
  if (/swiggy|zomato|restaurant|cafe|food|lunch|dinner|breakfast/.test(text)) return "Food";
  if (/amazon|flipkart|myntra|shopping|mall/.test(text)) return "Shopping";
  if (/movie|netflix|spotify|game|concert|entertain/.test(text)) return "Entertainment";
  if (/hospital|pharmacy|doctor|medicine|health/.test(text)) return "Health";
  if (/rent|landlord|house/.test(text)) return "Rent";
  if (/electricity|water|internet|wifi|bill|utility/.test(text)) return "Utilities";
  if (/school|college|course|book|education/.test(text)) return "Education";
  if (/loan|emi|bank|finance|insurance|investment/.test(text)) return "Finance";

  return "Other";
}

async function readDb(userId: string): Promise<LocalDbShape> {
  const db = await getDb();

  const expenses = await db.getAllAsync<LocalExpense>(
    `SELECT id, user_id, amount, category, merchant, date, source, notes, created_at
     FROM expenses
     WHERE user_id = ?
     ORDER BY date DESC`,
    [userId]
  );

  const budgets = await db.getAllAsync<LocalBudget>(
    `SELECT id, user_id, category, monthly_limit, created_at
     FROM budgets
     WHERE user_id = ?`,
    [userId]
  );

  return {
    expenses: expenses.map((expense) => ({ ...expense, amount: Number(expense.amount) })),
    budgets: budgets.map((budget) => ({ ...budget, monthly_limit: Number(budget.monthly_limit) })),
  };
}

function startOfCurrentMonthIso(): string {
  const now = new Date();
  const first = new Date(now.getFullYear(), now.getMonth(), 1);
  return first.toISOString();
}

export const localExpenseStore = {
  async getExpenses(userId: string): Promise<LocalExpense[]> {
    const db = await readDb(userId);
    return [...db.expenses].sort((a, b) => b.date.localeCompare(a.date));
  },

  async getExpensesByCategory(
    userId: string,
    category: string
  ): Promise<LocalExpense[]> {
    const db = await getDb();
    const rows = await db.getAllAsync<LocalExpense>(
      `SELECT id, user_id, amount, category, merchant, date,
              source, notes, created_at
       FROM expenses
       WHERE user_id = ? AND category = ?
       ORDER BY date DESC`,
      [userId, category]
    );
    return rows.map((e) => ({ ...e, amount: Number(e.amount) }));
  },

  async createExpense(
    userId: string,
    data: { amount: number; category?: string; merchant?: string; notes?: string; source?: string; date?: string }
  ): Promise<LocalExpense> {
    const db = await getDb();
    const nowIso = new Date().toISOString();

    const category = data.category?.trim() || inferCategory({ merchant: data.merchant, notes: data.notes });

    const expense: LocalExpense = {
      id: makeId("exp"),
      user_id: userId,
      amount: Number(data.amount),
      category,
      merchant: data.merchant,
      date: data.date ?? nowIso,
      source: data.source ?? "manual",
      notes: data.notes,
      created_at: nowIso,
    };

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
    );

    try {
      const statusList = await localExpenseStore.getBudgetStatus(userId);
      const categoryStatus = statusList.find(
        (s) => s.category === expense.category
      );
      if (categoryStatus) {
        if (categoryStatus.status === "exceeded") {
          void NotificationService.notifyBudgetExceeded(
            expense.category,
            categoryStatus.spent,
            categoryStatus.monthly_limit
          );
        } else if (categoryStatus.status === "warning") {
          void NotificationService.notifyBudgetWarning(
            expense.category,
            categoryStatus.percentage_used
          );
        }
      }
    } catch {
      // never block the expense save for notification failures
    }

    return expense;
  },

  async deleteExpense(userId: string, expenseId: string): Promise<{ message: string }> {
    const db = await getDb();
    await db.runAsync(`DELETE FROM expenses WHERE id = ? AND user_id = ?`, [expenseId, userId]);
    return { message: "Expense deleted successfully" };
  },

  async updateExpense(
    userId: string,
    expenseId: string,
    data: Partial<{
      amount: number;
      category: string;
      merchant: string;
      notes: string;
    }>
  ): Promise<LocalExpense | null> {
    const db = await getDb();
    const fields = Object.keys(data)
      .map((k) => `${k} = ?`)
      .join(", ");
    const values = [...Object.values(data), expenseId, userId];
    await db.runAsync(
      `UPDATE expenses SET ${fields} WHERE id = ? AND user_id = ?`,
      values
    );
    const updated = await db.getFirstAsync<LocalExpense>(
      `SELECT * FROM expenses WHERE id = ? AND user_id = ?`,
      [expenseId, userId]
    );
    return updated
      ? { ...updated, amount: Number(updated.amount) }
      : null;
  },

  async upsertExpense(expense: LocalExpense): Promise<void> {
    const db = await getDb();
    await db.runAsync(
      `INSERT INTO expenses (id, user_id, amount, category, merchant, date, source, notes, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET
         amount = excluded.amount,
         category = excluded.category,
         merchant = excluded.merchant,
         date = excluded.date,
         source = excluded.source,
         notes = excluded.notes`,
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
    );
  },

  async upsertBudget(budget: LocalBudget): Promise<void> {
    const db = await getDb();
    await db.runAsync(
      `INSERT INTO budgets (id, user_id, category, monthly_limit, created_at)
       VALUES (?, ?, ?, ?, ?)
       ON CONFLICT(user_id, category)
       DO UPDATE SET monthly_limit = excluded.monthly_limit, id = excluded.id`,
      [budget.id, budget.user_id, budget.category, budget.monthly_limit, budget.created_at]
    );
  },

  async getSummary(userId: string): Promise<{ total: number; by_category: Record<string, number>; count: number }> {
    const db = await readDb(userId);
    const total = db.expenses.reduce((sum, expense) => sum + expense.amount, 0);
    const byCategory: Record<string, number> = {};

    for (const expense of db.expenses) {
      byCategory[expense.category] = (byCategory[expense.category] ?? 0) + expense.amount;
    }

    return {
      total: Number(total.toFixed(2)),
      by_category: Object.fromEntries(
        Object.entries(byCategory).map(([key, value]) => [key, Number(value.toFixed(2))])
      ),
      count: db.expenses.length,
    };
  },

  async getBudgets(userId: string): Promise<LocalBudget[]> {
    const db = await readDb(userId);
    return db.budgets;
  },

  async createBudget(
    userId: string,
    data: { category: string; monthly_limit: number }
  ): Promise<LocalBudget> {
    const db = await getDb();
    const nowIso = new Date().toISOString();

    const budget: LocalBudget = {
      id: makeId("bud"),
      user_id: userId,
      category: data.category,
      monthly_limit: Number(data.monthly_limit),
      created_at: nowIso,
    };

    await db.runAsync(
      `INSERT INTO budgets (id, user_id, category, monthly_limit, created_at)
       VALUES (?, ?, ?, ?, ?)
       ON CONFLICT(user_id, category)
       DO UPDATE SET monthly_limit = excluded.monthly_limit`,
      [budget.id, budget.user_id, budget.category, budget.monthly_limit, budget.created_at]
    );

    const saved = await db.getFirstAsync<LocalBudget>(
      `SELECT id, user_id, category, monthly_limit, created_at
       FROM budgets
       WHERE user_id = ? AND category = ?`,
      [userId, data.category]
    );

    if (saved) {
      return { ...saved, monthly_limit: Number(saved.monthly_limit) };
    }

    return budget;
  },

  async getBudgetStatus(userId: string): Promise<
    Array<{
      category: string;
      monthly_limit: number;
      spent: number;
      remaining: number;
      percentage_used: number;
      status: "ok" | "warning" | "exceeded";
    }>
  > {
    const db = await readDb(userId);
    const monthStartIso = startOfCurrentMonthIso();
    const thisMonthExpenses = db.expenses.filter((expense) => expense.date >= monthStartIso);

    const spending: Record<string, number> = {};
    for (const expense of thisMonthExpenses) {
      spending[expense.category] = (spending[expense.category] ?? 0) + expense.amount;
    }

    return db.budgets.map((budget) => {
      const spent = Number((spending[budget.category] ?? 0).toFixed(2));
      const remaining = Number((budget.monthly_limit - spent).toFixed(2));
      const percentage = budget.monthly_limit > 0 ? Number(((spent / budget.monthly_limit) * 100).toFixed(1)) : 0;

      let status: "ok" | "warning" | "exceeded" = "ok";
      if (percentage >= 100) status = "exceeded";
      else if (percentage >= 80) status = "warning";

      return {
        category: budget.category,
        monthly_limit: budget.monthly_limit,
        spent,
        remaining,
        percentage_used: percentage,
        status,
      };
    });
  },

  async getRecurringExpenses(userId: string): Promise<Array<{
    merchant: string;
    category: string;
    avgAmount: number;
    lastDate: string;
    nextExpectedDate: string;
    daysSinceExpected: number;
  }>> {
    const db = await getDb();
    const rows = await db.getAllAsync<LocalExpense>(
      `SELECT * FROM expenses WHERE user_id = ? ORDER BY date ASC`,
      [userId]
    );

    const byMerchant = new Map<string, LocalExpense[]>();
    for (const e of rows) {
      const key = (e.merchant ?? e.category).toLowerCase();
      const arr = byMerchant.get(key) ?? [];
      arr.push(e);
      byMerchant.set(key, arr);
    }

    const results: Array<{
      merchant: string;
      category: string;
      avgAmount: number;
      lastDate: string;
      nextExpectedDate: string;
      daysSinceExpected: number;
    }> = [];

    for (const [, exps] of byMerchant) {
      if (exps.length < 2) continue;

      const dates = exps.map((e) => new Date(e.date).getTime()).sort((a, b) => a - b);
      const gaps: number[] = [];
      for (let i = 1; i < dates.length; i++) {
        gaps.push((dates[i] - dates[i - 1]) / (1000 * 60 * 60 * 24));
      }
      const medianGap = gaps.sort((a, b) => a - b)[Math.floor(gaps.length / 2)];

      if (medianGap >= 25 && medianGap <= 35) {
        const last = exps[exps.length - 1];
        const avgAmount = Number(
          (exps.reduce((s, e) => s + e.amount, 0) / exps.length).toFixed(2)
        );
        const nextMs = new Date(last.date).getTime() + medianGap * 24 * 60 * 60 * 1000;
        const nextExpectedDate = new Date(nextMs).toISOString();
        const daysSinceExpected = Math.floor(
          (Date.now() - nextMs) / (1000 * 60 * 60 * 24)
        );
        results.push({
          merchant: last.merchant ?? last.category,
          category: last.category,
          avgAmount,
          lastDate: last.date,
          nextExpectedDate,
          daysSinceExpected,
        });
      }
    }

    return results.sort((a, b) => b.daysSinceExpected - a.daysSinceExpected);
  },
};
