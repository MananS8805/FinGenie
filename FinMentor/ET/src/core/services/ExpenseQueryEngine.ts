import { createEmptyUserProfile } from "../models/UserProfile";
import { GeminiService } from "./GeminiService";
import { localExpenseStore } from "./localExpenseStore";
import { useAppStore } from "./store";

const CATEGORIES = [
  "food", "transport", "shopping", "entertainment",
  "health", "utilities", "education", "finance", "rent", "other",
];

function matchCategory(text: string): string | null {
  const lower = text.toLowerCase();
  return CATEGORIES.find((c) => lower.includes(c)) ?? null;
}

function matchMerchant(text: string, merchants: string[]): string | null {
  const lower = text.toLowerCase();
  return merchants.find((m) => lower.includes(m.toLowerCase())) ?? null;
}

function formatINR(amount: number): string {
  return "₹" + Math.round(amount).toLocaleString("en-IN");
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-IN", {
    day: "numeric", month: "short", year: "numeric",
  });
}

async function buildGeminiContext(userId: string): Promise<string> {
  const [summary, expenses, budgets] = await Promise.all([
    localExpenseStore.getSummary(userId),
    localExpenseStore.getExpenses(userId),
    localExpenseStore.getBudgetStatus(userId),
  ]);

  const recentTx = expenses.slice(0, 30).map((e) =>
    `- ${formatDate(e.date)}: ${formatINR(e.amount)} at ${e.merchant ?? e.category} (${e.category})${e.notes ? ` — note: ${e.notes}` : ""}`
  ).join("\n");

  const budgetLines = budgets.map((b) =>
    `- ${b.category}: spent ${formatINR(b.spent)} of ${formatINR(b.monthly_limit)} (${b.status})`
  ).join("\n");

  const catBreakdown = Object.entries(summary.by_category)
    .sort((a, b) => b[1] - a[1])
    .map(([cat, amt]) => `- ${cat}: ${formatINR(amt)}`)
    .join("\n");

  return `You are a helpful personal finance assistant for an Indian user.
Answer questions about their expenses using ONLY the data below.
Be conversational, concise, and specific. Use ₹ for currency.
Format amounts in Indian numbering (e.g. ₹1,20,000 not ₹120000).

MONTHLY SUMMARY:
Total spent: ${formatINR(summary.total)}
Transactions: ${summary.count}

SPENDING BY CATEGORY:
${catBreakdown}

BUDGET STATUS:
${budgetLines}

RECENT TRANSACTIONS (last 30):
${recentTx}

Answer the user's question using only the above data.
If asked for advice, be specific and reference actual numbers.
Never invent transactions that are not in the list above.`;
}

export interface QueryResult {
  answer: string;
  source: "local" | "gemini";
}

export const ExpenseQueryEngine = {

  async query(userId: string, userMessage: string): Promise<QueryResult> {
    const lower = userMessage.toLowerCase();
    const expenses = await localExpenseStore.getExpenses(userId);

    const merchants = [
      ...new Set(
        expenses
          .map((e) => e.merchant)
          .filter((m): m is string => Boolean(m))
      ),
    ];

    // RULE 1: last spend on [category]
    if (/last.*(spend|spent|expense|buy|bought).*on|on.*last.*(spend|spent)/.test(lower)) {
      const cat = matchCategory(lower);
      if (cat) {
        const match = expenses.find(
          (e) => e.category.toLowerCase() === cat
        );
        if (match) {
          const merchant = match.merchant ? ` at ${match.merchant}` : "";
          const note = match.notes ? ` for ${match.notes}` : "";
          return {
            answer: `Your last ${match.category} expense was ${formatINR(match.amount)}${merchant} on ${formatDate(match.date)}${note}.`,
            source: "local",
          };
        }
        return {
          answer: `You have no ${cat} expenses recorded yet.`,
          source: "local",
        };
      }
    }

    // RULE 2: total / how much on [category] this month
    if (/(total|how much|spent|spend).*(this month|month)/.test(lower) ||
        /(this month|month).*(total|how much|spent|spend)/.test(lower)) {
      const cat = matchCategory(lower);
      const now = new Date();
      const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();
      const thisMonth = expenses.filter((e) => e.date >= monthStart);
      if (cat) {
        const catExpenses = thisMonth.filter(
          (e) => e.category.toLowerCase() === cat
        );
        const total = catExpenses.reduce((s, e) => s + e.amount, 0);
        return {
          answer: `You spent ${formatINR(total)} on ${cat.charAt(0).toUpperCase() + cat.slice(1)} this month across ${catExpenses.length} transaction${catExpenses.length !== 1 ? "s" : ""}.`,
          source: "local",
        };
      }
      const total = thisMonth.reduce((s, e) => s + e.amount, 0);
      return {
        answer: `You spent ${formatINR(total)} this month across ${thisMonth.length} transactions.`,
        source: "local",
      };
    }

    // RULE 3: biggest / largest expense
    if (/(biggest|largest|most expensive|highest).*expense/.test(lower)) {
      const biggest = expenses.length > 0
        ? expenses.reduce((a, b) => (a.amount > b.amount ? a : b), expenses[0])
        : null;
      if (biggest) {
        const merchant = biggest.merchant ? ` at ${biggest.merchant}` : "";
        return {
          answer: `Your biggest expense is ${formatINR(biggest.amount)}${merchant} (${biggest.category}) on ${formatDate(biggest.date)}.`,
          source: "local",
        };
      }
      return {
        answer: "You have no expenses recorded yet.",
        source: "local",
      };
    }

    // RULE 4: how many times [merchant]
    if (/how many times|how often|frequency/.test(lower)) {
      const merchant = matchMerchant(lower, merchants);
      if (merchant) {
        const count = expenses.filter(
          (e) => e.merchant?.toLowerCase() === merchant.toLowerCase()
        ).length;
        return {
          answer: `You have visited ${merchant} ${count} time${count !== 1 ? "s" : ""} in your recorded expenses.`,
          source: "local",
        };
      }
    }

    // RULE 5: did I spend at/on [merchant]
    if (/did i (spend|buy|shop|visit|go to|order from)/.test(lower)) {
      const merchant = matchMerchant(lower, merchants);
      if (merchant) {
        const merchantExpenses = expenses.filter(
          (e) => e.merchant?.toLowerCase() === merchant.toLowerCase()
        );
        if (merchantExpenses.length > 0) {
          const total = merchantExpenses.reduce((s, e) => s + e.amount, 0);
          return {
            answer: `Yes, you have ${merchantExpenses.length} expense${merchantExpenses.length !== 1 ? "s" : ""} at ${merchant} totalling ${formatINR(total)}.`,
            source: "local",
          };
        }
        return {
          answer: `No expenses found for ${merchant} in your records.`,
          source: "local",
        };
      }
    }

    // FALLBACK: Gemini with full context
    try {
      const systemContext = await buildGeminiContext(userId);

      // GeminiService has sendMessage(message, profile, history?) in this codebase.
      const profile = useAppStore.getState().currentProfile ?? createEmptyUserProfile({
        id: userId,
        name: "User",
      });
      const combinedPrompt = `${systemContext}\n\nUser question: ${userMessage}`;
      const response = await GeminiService.sendMessage(combinedPrompt, profile, []);

      return {
        answer: response.modelMessage?.text ?? "I could not generate a response. Please try again.",
        source: "gemini",
      };
    } catch (error) {
      console.error("[ExpenseQueryEngine] Gemini fallback failed:", error);
      return {
        answer: "I could not answer that right now. Try asking about a specific category, merchant, or this month's spending.",
        source: "local",
      };
    }
  },
};
