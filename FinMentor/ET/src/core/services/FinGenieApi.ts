import { localExpenseStore, LocalExpense, LocalBudget } from "./localExpenseStore";

export type Expense = LocalExpense;
export type Budget = LocalBudget;
export type BudgetStatusType = "ok" | "warning" | "exceeded";

export interface ExpenseSummary {
  total: number;
  by_category: Record<string, number>;
  count: number;
}

export interface BudgetStatus {
  category: string;
  monthly_limit: number;
  spent: number;
  remaining: number;
  percentage_used: number;
  status: BudgetStatusType;
}

export interface CreateExpenseInput {
  amount: number;
  category?: string;
  merchant?: string;
  date?: string;
  source?: string;
  notes?: string;
}

export interface UpdateExpenseInput {
  amount?: number;
  category?: string;
  merchant?: string;
  notes?: string;
}

export interface CreateBudgetInput {
  category: string;
  monthly_limit: number;
}

export const api = {
  getExpenses: (userId: string) => localExpenseStore.getExpenses(userId),
  getExpensesByCategory: (userId: string, category: string) =>
    localExpenseStore.getExpensesByCategory(userId, category),
  getSummary: (userId: string) => localExpenseStore.getSummary(userId),
  createExpense: (userId: string, data: CreateExpenseInput) => localExpenseStore.createExpense(userId, data),
  deleteExpense: (userId: string, expenseId: string) => localExpenseStore.deleteExpense(userId, expenseId),
  updateExpense: (
    userId: string,
    expenseId: string,
    data: Parameters<typeof localExpenseStore.updateExpense>[2]
  ) => localExpenseStore.updateExpense(userId, expenseId, data),
  getBudgets: (userId: string) => localExpenseStore.getBudgets(userId),
  getBudgetStatus: (userId: string) => localExpenseStore.getBudgetStatus(userId),
  getRecurringExpenses: (userId: string) =>
    localExpenseStore.getRecurringExpenses(userId),
  createBudget: (userId: string, data: CreateBudgetInput) => localExpenseStore.createBudget(userId, data),
};

export const FinGenieDataBridge = {
  async syncExpensesToProfile(userId: string): Promise<{ monthlyExpenses: number }> {
    const summary = await localExpenseStore.getSummary(userId);
    return { monthlyExpenses: summary.total };
  },
};
