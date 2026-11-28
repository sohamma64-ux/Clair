import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  LayoutGrid,
  Menu,
  PieChart,
  Plus,
  RotateCcw,
  Target,
  X,
} from 'lucide-react';
import { BudgetsView } from './components/BudgetsView';
import { GoalsView } from './components/GoalsView';
import {
  CategoryModal,
  ContributeModal,
  GoalModal,
  TransactionModal,
} from './components/Modals';
import { OverviewView } from './components/OverviewView';
import { TransactionsView } from './components/TransactionsView';
import { SEED_STATE } from './data/seedData';
import {
  BudgetCategory,
  FinanceState,
  NavSection,
  SavingsGoal,
  Transaction,
} from './types/finance';
import { copy, formatCurrency, formatMonthLabel } from './utils/i18n';

const STORAGE_KEY = 'clair_finance_state_v1';

function loadInitialState(): FinanceState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return SEED_STATE;
    const parsed = JSON.parse(raw) as Partial<FinanceState>;
    if (!parsed || !Array.isArray(parsed.categories) || !Array.isArray(parsed.goals)) {
      return SEED_STATE;
    }
    return {
      ...SEED_STATE,
      ...parsed,
    };
  } catch {
    return SEED_STATE;
  }
}

export default function App() {
  const [state, setState] = useState<FinanceState>(loadInitialState);
  const [activeSection, setActiveSection] = useState<NavSection>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Modal states
  const [txModalOpen, setTxModalOpen] = useState(false);
  const [goalModalState, setGoalModalState] = useState<{
    open: boolean;
    editing: SavingsGoal | null;
  }>({ open: false, editing: null });
  const [contributeGoal, setContributeGoal] = useState<SavingsGoal | null>(null);
  const [categoryModalOpen, setCategoryModalOpen] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }, [state]);

  const t = copy[state.language];

  const availableMonths = useMemo(() => {
    const months = new Set<string>(['2026-11', '2026-10']);
    state.transactions.forEach((tx) => {
      if (tx.date && tx.date.length >= 7) {
        months.add(tx.date.slice(0, 7));
      }
    });
    return Array.from(months).sort((a, b) => b.localeCompare(a));
  }, [state.transactions]);

  const filteredTransactions = useMemo(() => {
    if (state.selectedMonth === 'all') return state.transactions;
    return state.transactions.filter((tx) =>
      tx.date.startsWith(state.selectedMonth)
    );
  }, [state.transactions, state.selectedMonth]);

  const totalVaultBalance = useMemo(
    () => state.goals.reduce((s, g) => s + g.currentAmount, 0),
    [state.goals]
  );

  /* ----------------------------- State Actions ---------------------------- */

  const handleAddTransaction = (tx: Omit<Transaction, 'id'>) => {
    const id = `tx-${Date.now()}`;
    setState((prev) => {
      const nextGoals =
        tx.type === 'savings' && tx.goalId
          ? prev.goals.map((g) =>
              g.id === tx.goalId
                ? { ...g, currentAmount: g.currentAmount + tx.amount }
                : g
            )
          : prev.goals;

      const txMonth = tx.date.slice(0, 7);
      const nextMonth =
        prev.selectedMonth !== 'all' && txMonth !== prev.selectedMonth
          ? txMonth
          : prev.selectedMonth;

      return {
        ...prev,
        goals: nextGoals,
        selectedMonth: nextMonth,
        transactions: [{ ...tx, id }, ...prev.transactions],
      };
    });
  };

  const handleDeleteTransaction = (id: string) => {
    setState((prev) => {
      const target = prev.transactions.find((tx) => tx.id === id);
      const nextGoals =
        target && target.type === 'savings' && target.goalId
          ? prev.goals.map((g) =>
              g.id === target.goalId
                ? { ...g, currentAmount: Math.max(0, g.currentAmount - target.amount) }
                : g
            )
          : prev.goals;

      return {
        ...prev,
        goals: nextGoals,
        transactions: prev.transactions.filter((tx) => tx.id !== id),
      };
    });
  };

  const handleSaveGoal = (goalData: Omit<SavingsGoal, 'id'>, existingId?: string) => {
    setState((prev) => {
      if (existingId) {
        return {
          ...prev,
          goals: prev.goals.map((g) =>
            g.id === existingId ? { ...g, ...goalData } : g
          ),
        };
      }
      return {
        ...prev,
        goals: [...prev.goals, { ...goalData, id: `goal-${Date.now()}` }],
      };
    });
  };

  const handleContributeGoal = (goalId: string, amount: number) => {
    const goal = state.goals.find((g) => g.id === goalId);
    const today =
      state.selectedMonth === 'all' ? '2026-11-28' : `${state.selectedMonth}-28`;
    const newTx: Transaction = {
      id: `tx-${Date.now()}`,
      date: today,
      description: `Contribution · ${
        goal ? (state.language === 'fr' ? goal.nameFr : goal.name) : 'Vault'
      }`,
      amount,
      type: 'savings',
      goalId,
    };

    setState((prev) => ({
      ...prev,
      goals: prev.goals.map((g) =>
        g.id === goalId ? { ...g, currentAmount: g.currentAmount + amount } : g
      ),
      transactions: [newTx, ...prev.transactions],
    }));
  };

  const handleDeleteGoal = (goalId: string) => {
    setState((prev) => ({
      ...prev,
      goals: prev.goals.filter((g) => g.id !== goalId),
    }));
  };

  const handleUpdateCategoryLimit = (categoryId: string, newLimit: number) => {
    setState((prev) => ({
      ...prev,
      categories: prev.categories.map((c) =>
        c.id === categoryId ? { ...c, monthlyLimit: newLimit } : c
      ),
    }));
  };

  const handleAddCategory = (catData: Omit<BudgetCategory, 'id'>) => {
    setState((prev) => ({
      ...prev,
      categories: [...prev.categories, { ...catData, id: `cat-${Date.now()}` }],
    }));
  };

  const handleDeleteCategory = (categoryId: string) => {
    setState((prev) => ({
      ...prev,
      categories: prev.categories.filter((c) => c.id !== categoryId),
    }));
  };

  const handleResetDemo = () => {
    setState(SEED_STATE);
  };

  const navItems: { id: NavSection; label: string; icon: React.ReactNode }[] = [
    { id: 'overview', label: t.nav.overview, icon: <LayoutGrid className="h-4 w-4" /> },
    { id: 'budgets', label: t.nav.budgets, icon: <PieChart className="h-4 w-4" /> },
    { id: 'goals', label: t.nav.goals, icon: <Target className="h-4 w-4" /> },
    {
      id: 'transactions',
      label: t.nav.transactions,
      icon: <ArrowLeftRight className="h-4 w-4" />,
    },
  ];

  const activeNavLabel = navItems.find((n) => n.id === activeSection)?.label ?? '';

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden w-60 shrink-0 flex-col justify-between border-r border-slate-200 bg-white lg:flex">
        <div>
          <div className="flex h-16 items-center px-6 border-b border-slate-100">
            <span className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap">
              {t.brand}
            </span>
          </div>

          <nav className="p-4 space-y-1" aria-label="Primary navigation">
            {navItems.map((item) => {
              const active = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveSection(item.id)}
                  className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium whitespace-nowrap transition-colors ${
                    active
                      ? 'bg-slate-900 text-white'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  {item.icon}
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Clean Sidebar Vault Balance Footer */}
        <div className="border-t border-slate-100 p-5">
          <p className="text-xs font-medium text-slate-500">{t.goals.totalSaved}</p>
          <p className="mt-1 font-mono text-lg font-semibold text-teal-700 tabular-nums">
            {formatCurrency(totalVaultBalance, state.currency, state.language)}
          </p>
        </div>
      </aside>

      {/* Mobile Drawer Navigation */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-40 flex lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Mobile navigation"
        >
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-50 flex w-64 flex-col justify-between bg-white p-4 shadow-xl">
            <div>
              <div className="flex items-center justify-between pb-4 border-b border-slate-100">
                <span className="font-display text-lg font-bold text-slate-900">
                  {t.brand}
                </span>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100"
                  aria-label="Close navigation"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <nav className="mt-4 space-y-1">
                {navItems.map((item) => {
                  const active = activeSection === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setActiveSection(item.id);
                        setMobileMenuOpen(false);
                      }}
                      className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium whitespace-nowrap ${
                        active
                          ? 'bg-slate-900 text-white'
                          : 'text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      {item.icon}
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </nav>
            </div>
            <div className="border-t border-slate-100 pt-4">
              <p className="text-xs text-slate-500">{t.goals.totalSaved}</p>
              <p className="mt-1 font-mono text-base font-semibold text-teal-700 tabular-nums">
                {formatCurrency(totalVaultBalance, state.currency, state.language)}
              </p>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Header */}
        <header className="flex h-16 items-center justify-between gap-8 border-b border-slate-200 bg-white px-4 sm:px-8">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100 lg:hidden"
              aria-label="Open navigation"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex items-center gap-2 text-sm whitespace-nowrap">
              <span className="font-display font-semibold text-slate-900 lg:hidden">
                {t.brand}
              </span>
              <span className="text-slate-300 lg:hidden" aria-hidden="true">
                /
              </span>
              <h1 className="font-display text-base font-semibold text-slate-900">
                {activeNavLabel}
              </h1>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setTxModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-teal-700 px-4 py-2 text-xs font-medium text-white whitespace-nowrap shrink-0 transition-colors hover:bg-teal-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 focus-visible:ring-offset-2"
          >
            <Plus className="h-3.5 w-3.5" />
            {t.actions.logTransaction}
          </button>
        </header>

        {/* Workspace Controls Toolbar */}
        <div className="border-b border-slate-200 bg-slate-50/80 px-4 py-3 sm:px-8">
          <div className="mx-auto flex max-w-[1200px] flex-wrap items-center justify-between gap-3">
            {/* Period Selector */}
            <div className="flex items-center gap-1.5 overflow-x-auto">
              {availableMonths.map((month) => {
                const active = state.selectedMonth === month;
                return (
                  <button
                    key={month}
                    type="button"
                    onClick={() =>
                      setState((prev) => ({ ...prev, selectedMonth: month }))
                    }
                    className={`rounded-md px-3 py-1.5 text-xs font-medium capitalize whitespace-nowrap shrink-0 transition-colors ${
                      active
                        ? 'bg-white text-slate-900 border border-slate-200 shadow-2xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {formatMonthLabel(month, state.language)}
                  </button>
                );
              })}
              <button
                type="button"
                onClick={() =>
                  setState((prev) => ({ ...prev, selectedMonth: 'all' }))
                }
                className={`rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                  state.selectedMonth === 'all'
                    ? 'bg-white text-slate-900 border border-slate-200 shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {formatMonthLabel('all', state.language)}
              </button>
            </div>

            {/* Currency, Language & Reset */}
            <div className="flex items-center gap-2 shrink-0">
              <div className="flex items-center rounded-lg border border-slate-200 bg-white p-0.5">
                {(['EUR', 'USD'] as const).map((curr) => (
                  <button
                    key={curr}
                    type="button"
                    onClick={() => setState((prev) => ({ ...prev, currency: curr }))}
                    className={`rounded-md px-2.5 py-1 font-mono text-xs font-medium whitespace-nowrap transition-colors ${
                      state.currency === curr
                        ? 'bg-slate-900 text-white'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {curr === 'EUR' ? '€ EUR' : '$ USD'}
                  </button>
                ))}
              </div>

              <div className="flex items-center rounded-lg border border-slate-200 bg-white p-0.5">
                {(['en', 'fr'] as const).map((lang) => (
                  <button
                    key={lang}
                    type="button"
                    onClick={() => setState((prev) => ({ ...prev, language: lang }))}
                    className={`rounded-md px-2.5 py-1 text-xs font-medium uppercase whitespace-nowrap transition-colors ${
                      state.language === lang
                        ? 'bg-slate-900 text-white'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {lang}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={handleResetDemo}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 whitespace-nowrap shrink-0 transition-colors hover:bg-slate-100 hover:text-slate-900"
                title={t.actions.resetDemo}
              >
                <RotateCcw className="h-3 w-3" />
                <span className="hidden sm:inline">{t.actions.resetDemo}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Viewport Body */}
        <main className="flex-1 px-4 py-6 sm:px-8">
          <div className="mx-auto max-w-[1200px]">
            {activeSection === 'overview' && (
              <OverviewView
                language={state.language}
                currency={state.currency}
                categories={state.categories}
                goals={state.goals}
                transactions={filteredTransactions}
                allTransactions={state.transactions}
                selectedMonth={state.selectedMonth}
                targetSavingsRate={state.targetSavingsRate}
                onUpdateTargetSavingsRate={(rate) =>
                  setState((prev) => ({ ...prev, targetSavingsRate: rate }))
                }
                onOpenContribute={(goal) => setContributeGoal(goal)}
                onOpenNewGoal={() => setGoalModalState({ open: true, editing: null })}
                onOpenNewTransaction={() => setTxModalOpen(true)}
                onDeleteTransaction={handleDeleteTransaction}
                onNavigate={setActiveSection}
              />
            )}

            {activeSection === 'budgets' && (
              <BudgetsView
                language={state.language}
                currency={state.currency}
                categories={state.categories}
                transactions={filteredTransactions}
                selectedMonth={state.selectedMonth}
                onUpdateCategoryLimit={handleUpdateCategoryLimit}
                onDeleteCategory={handleDeleteCategory}
                onOpenNewCategory={() => setCategoryModalOpen(true)}
              />
            )}

            {activeSection === 'goals' && (
              <GoalsView
                language={state.language}
                currency={state.currency}
                goals={state.goals}
                onOpenNewGoal={() => setGoalModalState({ open: true, editing: null })}
                onEditGoal={(goal) => setGoalModalState({ open: true, editing: goal })}
                onContributeGoal={(goal) => setContributeGoal(goal)}
                onDeleteGoal={handleDeleteGoal}
              />
            )}

            {activeSection === 'transactions' && (
              <TransactionsView
                language={state.language}
                currency={state.currency}
                categories={state.categories}
                goals={state.goals}
                transactions={filteredTransactions}
                onDeleteTransaction={handleDeleteTransaction}
                onOpenNewTransaction={() => setTxModalOpen(true)}
              />
            )}
          </div>
        </main>
      </div>

      {/* Interactive Modals */}
      {txModalOpen && (
        <TransactionModal
          language={state.language}
          currency={state.currency}
          categories={state.categories}
          goals={state.goals}
          defaultMonth={state.selectedMonth}
          onClose={() => setTxModalOpen(false)}
          onSubmit={handleAddTransaction}
        />
      )}

      {goalModalState.open && (
        <GoalModal
          language={state.language}
          currency={state.currency}
          existing={goalModalState.editing}
          onClose={() => setGoalModalState({ open: false, editing: null })}
          onSubmit={handleSaveGoal}
        />
      )}

      {contributeGoal && (
        <ContributeModal
          language={state.language}
          currency={state.currency}
          goal={contributeGoal}
          onClose={() => setContributeGoal(null)}
          onContribute={handleContributeGoal}
        />
      )}

      {categoryModalOpen && (
        <CategoryModal
          language={state.language}
          currency={state.currency}
          onClose={() => setCategoryModalOpen(false)}
          onSubmit={handleAddCategory}
        />
      )}
    </div>
  );
}
