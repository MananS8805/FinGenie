import { localExpenseStore } from "./localExpenseStore";

export interface WeekdayWeekendSplit {
  weekdayTotal: number;
  weekendTotal: number;
  weekdayAvg: number;
  weekendAvg: number;
}

export interface MerchantStat {
  merchant: string;
  category: string;
  totalSpent: number;
  visitCount: number;
}

export interface InsightsSummary {
  dailyAverage: number;
  weekdayWeekend: WeekdayWeekendSplit;
  topMerchants: MerchantStat[];
  longestUnderBudgetStreak: number;
  mostExpensiveDay: { date: string; total: number } | null;
}

export const InsightsService = {
  async getInsights(userId: string): Promise<InsightsSummary> {
    const expenses = await localExpenseStore.getExpenses(userId);
    const budgets = await localExpenseStore.getBudgets(userId);

    const uniqueDays = new Set(expenses.map((e) => e.date.slice(0, 10)));
    const dailyAverage = uniqueDays.size > 0
      ? Number((expenses.reduce((s, e) => s + e.amount, 0) / uniqueDays.size).toFixed(2))
      : 0;

    let weekdayTotal = 0;
    let weekendTotal = 0;
    const weekdayDays = new Set<string>();
    const weekendDays = new Set<string>();
    for (const e of expenses) {
      const day = new Date(e.date).getDay();
      const dateKey = e.date.slice(0, 10);
      if (day === 0 || day === 6) {
        weekendTotal += e.amount;
        weekendDays.add(dateKey);
      } else {
        weekdayTotal += e.amount;
        weekdayDays.add(dateKey);
      }
    }
    const weekdayWeekend: WeekdayWeekendSplit = {
      weekdayTotal: Number(weekdayTotal.toFixed(2)),
      weekendTotal: Number(weekendTotal.toFixed(2)),
      weekdayAvg: weekdayDays.size > 0
        ? Number((weekdayTotal / weekdayDays.size).toFixed(2))
        : 0,
      weekendAvg: weekendDays.size > 0
        ? Number((weekendTotal / weekendDays.size).toFixed(2))
        : 0,
    };

    const merchantMap = new Map<string, MerchantStat>();
    for (const e of expenses) {
      const key = (e.merchant ?? e.category).toLowerCase();
      const existing = merchantMap.get(key);
      if (existing) {
        existing.totalSpent += e.amount;
        existing.visitCount += 1;
      } else {
        merchantMap.set(key, {
          merchant: e.merchant ?? e.category,
          category: e.category,
          totalSpent: e.amount,
          visitCount: 1,
        });
      }
    }
    const topMerchants = [...merchantMap.values()]
      .sort((a, b) => b.totalSpent - a.totalSpent)
      .slice(0, 5)
      .map((m) => ({ ...m, totalSpent: Number(m.totalSpent.toFixed(2)) }));

    const dayTotals = new Map<string, number>();
    for (const e of expenses) {
      const d = e.date.slice(0, 10);
      dayTotals.set(d, (dayTotals.get(d) ?? 0) + e.amount);
    }
    let mostExpensiveDay: { date: string; total: number } | null = null;
    for (const [date, total] of dayTotals) {
      if (!mostExpensiveDay || total > mostExpensiveDay.total) {
        mostExpensiveDay = { date, total: Number(total.toFixed(2)) };
      }
    }

    const budgetLimitMap = new Map(budgets.map((b) => [b.category, b.monthly_limit]));
    const sortedDays = [...uniqueDays].sort().reverse();
    let streak = 0;
    for (const day of sortedDays) {
      const dayExpenses = expenses.filter((e) => e.date.slice(0, 10) === day);
      const daySpend = new Map<string, number>();
      for (const e of dayExpenses) {
        daySpend.set(e.category, (daySpend.get(e.category) ?? 0) + e.amount);
      }
      const exceeded = [...daySpend.entries()].some(([cat, amt]) => {
        const limit = budgetLimitMap.get(cat);
        return limit !== undefined && amt > limit;
      });
      if (!exceeded) {
        streak++;
      } else {
        break;
      }
    }

    return {
      dailyAverage,
      weekdayWeekend,
      topMerchants,
      longestUnderBudgetStreak: streak,
      mostExpensiveDay,
    };
  },
};
