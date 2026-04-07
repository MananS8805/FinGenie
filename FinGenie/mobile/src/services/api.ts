import axios from 'axios'
import { localExpenseStore } from './localExpenseStore'

const MF_URL = process.env.EXPO_PUBLIC_MF_URL ?? 'http://localhost:5000'
export const mfApi = axios.create({ baseURL: MF_URL })

function wrapData<T>(data: T): Promise<{ data: T }> {
  return Promise.resolve({ data })
}

export const api = {
  // Expenses (offline-first, stored locally on device)
  getExpenses: async (userId: string) => wrapData(await localExpenseStore.getExpenses(userId)),
  getSummary: async (userId: string) => wrapData(await localExpenseStore.getSummary(userId)),
  createExpense: async (userId: string, data: any) => wrapData(await localExpenseStore.createExpense(userId, data)),

  // Budgets (offline-first, stored locally on device)
  getBudgets: async (userId: string) => wrapData(await localExpenseStore.getBudgets(userId)),
  getBudgetStatus: async (userId: string) => wrapData(await localExpenseStore.getBudgetStatus(userId)),
  createBudget: async (userId: string, data: any) => wrapData(await localExpenseStore.createBudget(userId, data)),

  // MF (server-backed)
  getRecommendations: (profile: any) => mfApi.post('/recommend', profile),
}