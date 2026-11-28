export type CurrencyCode = 'EUR' | 'USD';
export type Language = 'en' | 'fr';
export type BudgetGroup = 'needs' | 'wants';
export type TransactionType = 'expense' | 'income' | 'savings';
export type NavSection = 'overview' | 'budgets' | 'goals' | 'transactions';

export interface BudgetCategory {
  id: string;
  name: string;
  nameFr: string;
  color: string;
  monthlyLimit: number;
  group: BudgetGroup;
}

export interface SavingsGoal {
  id: string;
  name: string;
  nameFr: string;
  targetAmount: number;
  currentAmount: number;
  targetDate: string;
  color: string;
}

export interface Transaction {
  id: string;
  date: string; // YYYY-MM-DD
  description: string;
  amount: number;
  type: TransactionType;
  categoryId?: string;
  goalId?: string;
}

export interface FinanceState {
  categories: BudgetCategory[];
  goals: SavingsGoal[];
  transactions: Transaction[];
  currency: CurrencyCode;
  language: Language;
  targetSavingsRate: number; // percentage e.g. 25
  selectedMonth: string; // YYYY-MM or 'all'
}
