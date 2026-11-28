import React, { useMemo, useState } from 'react';
import { ArrowUpRight, Minus, Plus, Trash2 } from 'lucide-react';
import {
  BudgetCategory,
  CurrencyCode,
  Language,
  NavSection,
  SavingsGoal,
  Transaction,
} from '../types/finance';
import { copy, formatCurrency, formatPercent } from '../utils/i18n';
import { DonutSegment, MultiDonutChart, RingDonut } from './DonutChart';

interface OverviewViewProps {
  language: Language;
  currency: CurrencyCode;
  categories: BudgetCategory[];
  goals: SavingsGoal[];
  transactions: Transaction[];
  allTransactions: Transaction[];
  selectedMonth: string;
  targetSavingsRate: number;
  onUpdateTargetSavingsRate: (rate: number) => void;
  onOpenContribute: (goal: SavingsGoal) => void;
  onOpenNewGoal: () => void;
  onOpenNewTransaction: () => void;
  onDeleteTransaction: (id: string) => void;
  onNavigate: (section: NavSection) => void;
}

export const OverviewView: React.FC<OverviewViewProps> = ({
  language,
  currency,
  categories,
  goals,
  transactions,
  selectedMonth,
  targetSavingsRate,
  onUpdateTargetSavingsRate,
  onOpenContribute,
  onOpenNewGoal,
  onOpenNewTransaction,
  onDeleteTransaction,
  onNavigate,
}) => {
  const t = copy[language];
  const [chartMode, setChartMode] = useState<'category' | 'rule'>('category');
  const [hoveredSegmentId, setHoveredSegmentId] = useState<string | null>(null);
  const [pinnedSegmentId, setPinnedSegmentId] = useState<string | null>(null);

  const activeSegmentId = hoveredSegmentId ?? pinnedSegmentId;
  const monthMultiplier = selectedMonth === 'all' ? 2 : 1;

  const metrics = useMemo(() => {
    const income = transactions
      .filter((tx) => tx.type === 'income')
      .reduce((s, tx) => s + tx.amount, 0);
    const spent = transactions
      .filter((tx) => tx.type === 'expense')
      .reduce((s, tx) => s + tx.amount, 0);
    const savedTx = transactions
      .filter((tx) => tx.type === 'savings')
      .reduce((s, tx) => s + tx.amount, 0);

    const totalBudget = categories.reduce(
      (s, c) => s + c.monthlyLimit * monthMultiplier,
      0
    );

    const netSaved = Math.max(0, income - spent);
    const savingsRate = income > 0 ? (netSaved / income) * 100 : 0;
    const spentOfIncomePct = income > 0 ? (spent / income) * 100 : 0;
    const budgetUsedPct = totalBudget > 0 ? (spent / totalBudget) * 100 : 0;
    const remainingBudget = totalBudget - spent;
    const remainingBudgetPct =
      totalBudget > 0 ? Math.max(0, (remainingBudget / totalBudget) * 100) : 0;

    return {
      income,
      spent,
      savedTx,
      netSaved,
      savingsRate,
      spentOfIncomePct,
      totalBudget,
      budgetUsedPct,
      remainingBudget,
      remainingBudgetPct,
    };
  }, [transactions, categories, monthMultiplier]);

  const categoryRows = useMemo(() => {
    return categories.map((cat) => {
      const cap = cat.monthlyLimit * monthMultiplier;
      const spent = transactions
        .filter((tx) => tx.type === 'expense' && tx.categoryId === cat.id)
        .reduce((s, tx) => s + tx.amount, 0);
      const pctUsed = cap > 0 ? (spent / cap) * 100 : 0;
      const sharePct = metrics.spent > 0 ? (spent / metrics.spent) * 100 : 0;
      return {
        ...cat,
        cap,
        spent,
        pctUsed,
        sharePct,
      };
    });
  }, [categories, transactions, monthMultiplier, metrics.spent]);

  const ruleRows = useMemo(() => {
    const needsSpent = categoryRows
      .filter((c) => c.group === 'needs')
      .reduce((s, c) => s + c.spent, 0);
    const wantsSpent = categoryRows
      .filter((c) => c.group === 'wants')
      .reduce((s, c) => s + c.spent, 0);
    const savingsActual = metrics.netSaved;
    const base = metrics.income > 0 ? metrics.income : needsSpent + wantsSpent + savingsActual;

    return [
      {
        id: 'rule-needs',
        label: t.overview.needs,
        value: needsSpent,
        color: '#0F172A',
        targetPct: 50,
        actualPct: base > 0 ? (needsSpent / base) * 100 : 0,
      },
      {
        id: 'rule-wants',
        label: t.overview.wants,
        value: wantsSpent,
        color: '#D97706',
        targetPct: 30,
        actualPct: base > 0 ? (wantsSpent / base) * 100 : 0,
      },
      {
        id: 'rule-savings',
        label: t.overview.savingsLabel,
        value: savingsActual,
        color: '#0F766E',
        targetPct: 20,
        actualPct: base > 0 ? (savingsActual / base) * 100 : 0,
      },
    ];
  }, [categoryRows, metrics.netSaved, metrics.income, t.overview]);

  const donutSegments: DonutSegment[] = useMemo(() => {
    if (chartMode === 'category') {
      return categoryRows.map((c) => ({
        id: c.id,
        label: language === 'fr' ? c.nameFr : c.name,
        value: c.spent,
        color: c.color,
        formattedValue: formatCurrency(c.spent, currency, language),
      }));
    }
    return ruleRows.map((r) => ({
      id: r.id,
      label: r.label,
      value: r.value,
      color: r.color,
      formattedValue: formatCurrency(r.value, currency, language),
    }));
  }, [chartMode, categoryRows, ruleRows, language, currency]);

  const recentTransactions = useMemo(() => {
    return [...transactions]
      .sort((a, b) => b.date.localeCompare(a.date))
      .slice(0, 6);
  }, [transactions]);

  const totalVaultsSaved = useMemo(
    () => goals.reduce((s, g) => s + g.currentAmount, 0),
    [goals]
  );

  const isSavingsOnTarget = metrics.savingsRate >= targetSavingsRate;

  return (
    <div className="space-y-6">
      {/* Unified 4-Column KPI Strip */}
      <section
        aria-label="Key financial metrics"
        className="grid grid-cols-1 divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-4 lg:divide-x"
      >
        <div className="p-5 sm:border-b sm:border-slate-200 lg:border-b-0">
          <p className="text-xs font-medium text-slate-500">{t.kpis.netIncome}</p>
          <p className="mt-2 font-mono text-2xl font-semibold tracking-tight text-slate-900 tabular-nums">
            {formatCurrency(metrics.income, currency, language)}
          </p>
          <p className="mt-1.5 text-xs text-slate-500 tabular-nums">
            100% · {t.transactions.income}
          </p>
        </div>

        <div className="p-5 sm:border-b sm:border-slate-200 sm:border-l lg:border-b-0 lg:border-l-0">
          <p className="text-xs font-medium text-slate-500">{t.kpis.totalSpent}</p>
          <p className="mt-2 font-mono text-2xl font-semibold tracking-tight text-slate-900 tabular-nums">
            {formatCurrency(metrics.spent, currency, language)}
          </p>
          <p className="mt-1.5 text-xs text-slate-500 tabular-nums">
            <span className="font-mono font-medium text-slate-800">
              {formatPercent(metrics.spentOfIncomePct)}
            </span>{' '}
            {t.kpis.ofIncome}
          </p>
        </div>

        <div className="p-5">
          <p className="text-xs font-medium text-slate-500">{t.kpis.netSaved}</p>
          <p className="mt-2 font-mono text-2xl font-semibold tracking-tight text-teal-700 tabular-nums">
            {formatCurrency(metrics.netSaved, currency, language)}
          </p>
          <p className="mt-1.5 text-xs tabular-nums">
            <span className="font-mono font-semibold text-teal-700">
              {formatPercent(metrics.savingsRate)}
            </span>{' '}
            <span className="text-slate-500">{t.kpis.savingsRate}</span>
            <span className="mx-1.5 text-slate-300" aria-hidden="true">
              ·
            </span>
            <span
              className={
                isSavingsOnTarget ? 'font-medium text-emerald-700' : 'font-medium text-amber-700'
              }
            >
              {isSavingsOnTarget ? t.kpis.onTrack : t.kpis.belowTarget}
            </span>
          </p>
        </div>

        <div className="p-5 sm:border-l sm:border-slate-200 lg:border-l-0">
          <p className="text-xs font-medium text-slate-500">{t.kpis.remainingBudget}</p>
          <p
            className={`mt-2 font-mono text-2xl font-semibold tracking-tight tabular-nums ${
              metrics.remainingBudget < 0 ? 'text-red-600' : 'text-slate-900'
            }`}
          >
            {formatCurrency(metrics.remainingBudget, currency, language)}
          </p>
          <p className="mt-1.5 text-xs text-slate-500 tabular-nums">
            <span className="font-mono font-medium text-slate-800">
              {formatPercent(metrics.budgetUsedPct)}
            </span>{' '}
            {t.kpis.budgetUsed}
          </p>
        </div>
      </section>

      {/* Primary Asymmetric Split: Donut Breakdown (7 cols) + Savings Rings (5 cols) */}
      <div className="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-12">
        {/* Left: Budget Allocation & Spending Donut */}
        <section className="flex flex-col rounded-xl border border-slate-200 bg-white p-6 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900">
                {t.overview.budgetBreakdown}
              </h2>
              <p className="mt-0.5 text-xs text-slate-500 tabular-nums">
                {formatCurrency(metrics.spent, currency, language)} /{' '}
                {formatCurrency(metrics.totalBudget, currency, language)} ·{' '}
                {formatPercent(metrics.budgetUsedPct)} {t.overview.used}
              </p>
            </div>

            <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1">
              <button
                type="button"
                onClick={() => {
                  setChartMode('category');
                  setPinnedSegmentId(null);
                }}
                className={`rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                  chartMode === 'category'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {t.overview.byCategory}
              </button>
              <button
                type="button"
                onClick={() => {
                  setChartMode('rule');
                  setPinnedSegmentId(null);
                }}
                className={`rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                  chartMode === 'rule'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {t.overview.rule503020}
              </button>
            </div>
          </div>

          <div className="mt-6 flex flex-1 flex-col items-center gap-8 md:flex-row md:items-center">
            <div className="flex flex-col items-center">
              <MultiDonutChart
                segments={donutSegments}
                size={240}
                strokeWidth={32}
                activeId={activeSegmentId}
                onHover={setHoveredSegmentId}
                onSelect={(id) =>
                  setPinnedSegmentId((prev) => (prev === id ? null : id))
                }
                centerLabel={
                  chartMode === 'category'
                    ? t.kpis.totalSpent
                    : t.kpis.netIncome
                }
                centerValue={formatCurrency(
                  chartMode === 'category' ? metrics.spent : metrics.income,
                  currency,
                  language
                )}
                centerPercent={
                  chartMode === 'category'
                    ? `${formatPercent(metrics.budgetUsedPct)} ${t.overview.used}`
                    : `${formatPercent(metrics.savingsRate)} saved`
                }
              />
            </div>

            {/* Breakdown List */}
            <div className="w-full flex-1 divide-y divide-slate-100">
              {chartMode === 'category'
                ? categoryRows.map((cat) => {
                    const isOver = cat.pctUsed > 100;
                    const isWarn = cat.pctUsed >= 85 && cat.pctUsed <= 100;
                    const isSelected = activeSegmentId === cat.id;

                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onMouseEnter={() => setHoveredSegmentId(cat.id)}
                        onMouseLeave={() => setHoveredSegmentId(null)}
                        onClick={() =>
                          setPinnedSegmentId((prev) => (prev === cat.id ? null : cat.id))
                        }
                        className={`w-full py-3 text-left transition-colors first:pt-0 last:pb-0 focus-visible:outline-none ${
                          isSelected ? 'opacity-100' : activeSegmentId ? 'opacity-50' : 'opacity-100'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-3">
                          <div className="flex min-w-0 items-center gap-2.5">
                            <span
                              className="h-2.5 w-2.5 shrink-0 rounded-[2px]"
                              style={{ backgroundColor: cat.color }}
                              aria-hidden="true"
                            />
                            <span className="truncate text-sm font-medium text-slate-900">
                              {language === 'fr' ? cat.nameFr : cat.name}
                            </span>
                          </div>
                          <div className="flex items-baseline gap-2 shrink-0 tabular-nums">
                            <span className="font-mono text-sm font-semibold text-slate-900">
                              {formatCurrency(cat.spent, currency, language)}
                            </span>
                            <span className="font-mono text-xs text-slate-400">
                              / {formatCurrency(cat.cap, currency, language)}
                            </span>
                          </div>
                        </div>

                        <div className="mt-2 flex items-center gap-3">
                          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-100">
                            <div
                              className="h-full rounded-full transition-all duration-300"
                              style={{
                                width: `${Math.min(100, cat.pctUsed)}%`,
                                backgroundColor: isOver
                                  ? '#DC2626'
                                  : isWarn
                                  ? '#D97706'
                                  : cat.color,
                              }}
                            />
                          </div>
                          <div className="flex items-center gap-1.5 text-xs tabular-nums shrink-0">
                            <span
                              className={`font-mono font-semibold ${
                                isOver
                                  ? 'text-red-600'
                                  : isWarn
                                  ? 'text-amber-700'
                                  : 'text-slate-700'
                              }`}
                            >
                              {formatPercent(cat.pctUsed, 0)}
                            </span>
                            <span className="text-slate-300" aria-hidden="true">
                              ·
                            </span>
                            <span className="font-mono text-slate-500">
                              {formatPercent(cat.sharePct, 0)} {t.overview.share}
                            </span>
                          </div>
                        </div>
                      </button>
                    );
                  })
                : ruleRows.map((row) => {
                    const isSelected = activeSegmentId === row.id;
                    return (
                      <button
                        key={row.id}
                        type="button"
                        onMouseEnter={() => setHoveredSegmentId(row.id)}
                        onMouseLeave={() => setHoveredSegmentId(null)}
                        onClick={() =>
                          setPinnedSegmentId((prev) => (prev === row.id ? null : row.id))
                        }
                        className={`w-full py-3.5 text-left transition-opacity first:pt-0 last:pb-0 ${
                          isSelected ? 'opacity-100' : activeSegmentId ? 'opacity-50' : 'opacity-100'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-3">
                          <div className="flex items-center gap-2.5">
                            <span
                              className="h-2.5 w-2.5 shrink-0 rounded-[2px]"
                              style={{ backgroundColor: row.color }}
                              aria-hidden="true"
                            />
                            <span className="text-sm font-medium text-slate-900">
                              {row.label}
                            </span>
                          </div>
                          <span className="font-mono text-sm font-semibold text-slate-900 tabular-nums">
                            {formatCurrency(row.value, currency, language)}
                          </span>
                        </div>
                        <div className="mt-2 flex items-center gap-3">
                          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-100">
                            <div
                              className="h-full rounded-full transition-all duration-300"
                              style={{
                                width: `${Math.min(100, row.actualPct)}%`,
                                backgroundColor: row.color,
                              }}
                            />
                          </div>
                          <span className="font-mono text-xs text-slate-600 tabular-nums shrink-0">
                            {t.overview.actual} <strong>{formatPercent(row.actualPct, 1)}</strong> ·{' '}
                            {t.overview.recommended} {row.targetPct}%
                          </span>
                        </div>
                      </button>
                    );
                  })}
            </div>
          </div>
        </section>

        {/* Right: Savings Rate Ring + Individual Goal Donut Rings */}
        <section className="flex flex-col rounded-xl border border-slate-200 bg-white p-6 lg:col-span-5">
          <div className="flex items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900">
                {t.overview.savingsProgress}
              </h2>
              <p className="mt-0.5 text-xs text-slate-500 tabular-nums">
                {t.overview.totalInVaults}:{' '}
                <span className="font-mono font-medium text-slate-800">
                  {formatCurrency(totalVaultsSaved, currency, language)}
                </span>
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenNewGoal}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 whitespace-nowrap shrink-0 transition-colors hover:bg-slate-50"
            >
              <Plus className="h-3.5 w-3.5" />
              {t.actions.newGoal}
            </button>
          </div>

          {/* Monthly Savings Rate Ring Header */}
          <div className="mt-5 flex items-center justify-between gap-4 border-b border-slate-100 pb-5">
            <div className="flex items-center gap-4">
              <RingDonut
                percentage={metrics.savingsRate}
                size={76}
                strokeWidth={7}
                color={isSavingsOnTarget ? '#0F766E' : '#D97706'}
                centerLabel={formatPercent(metrics.savingsRate, 0)}
                textSizeClass="text-sm"
              />
              <div>
                <p className="text-sm font-semibold text-slate-900">
                  {t.overview.monthlySavingsRate}
                </p>
                <p className="mt-0.5 text-xs text-slate-500 tabular-nums">
                  {formatCurrency(metrics.netSaved, currency, language)} ·{' '}
                  <span
                    className={
                      isSavingsOnTarget ? 'font-medium text-emerald-700' : 'font-medium text-amber-700'
                    }
                  >
                    {isSavingsOnTarget ? t.kpis.onTrack : t.kpis.belowTarget}
                  </span>
                </p>
              </div>
            </div>

            {/* Target Savings Rate Adjuster */}
            <div className="flex flex-col items-end">
              <span className="text-[11px] text-slate-500">{t.kpis.target}</span>
              <div className="mt-1 flex items-center gap-1 rounded-lg border border-slate-200 px-1.5 py-1">
                <button
                  type="button"
                  onClick={() => onUpdateTargetSavingsRate(Math.max(5, targetSavingsRate - 5))}
                  className="inline-flex h-6 w-6 items-center justify-center rounded text-slate-600 hover:bg-slate-100"
                  aria-label="Decrease target savings rate"
                >
                  <Minus className="h-3 w-3" />
                </button>
                <span className="w-9 text-center font-mono text-xs font-semibold text-slate-900 tabular-nums">
                  {targetSavingsRate}%
                </span>
                <button
                  type="button"
                  onClick={() => onUpdateTargetSavingsRate(Math.min(80, targetSavingsRate + 5))}
                  className="inline-flex h-6 w-6 items-center justify-center rounded text-slate-600 hover:bg-slate-100"
                  aria-label="Increase target savings rate"
                >
                  <Plus className="h-3 w-3" />
                </button>
              </div>
            </div>
          </div>

          {/* Individual Savings Goals with Ring Donuts */}
          <div className="mt-2 flex-1 divide-y divide-slate-100">
            {goals.slice(0, 4).map((goal) => {
              const pct =
                goal.targetAmount > 0
                  ? (goal.currentAmount / goal.targetAmount) * 100
                  : 0;
              return (
                <div
                  key={goal.id}
                  className="flex items-center justify-between gap-3 py-3.5 last:pb-0"
                >
                  <div className="flex min-w-0 items-center gap-3.5">
                    <RingDonut
                      percentage={pct}
                      size={52}
                      strokeWidth={5}
                      color={goal.color}
                      centerLabel={`${Math.round(pct)}%`}
                      textSizeClass="text-[11px]"
                    />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-slate-900">
                        {language === 'fr' ? goal.nameFr : goal.name}
                      </p>
                      <p className="mt-0.5 font-mono text-xs text-slate-500 tabular-nums">
                        {formatCurrency(goal.currentAmount, currency, language)} /{' '}
                        {formatCurrency(goal.targetAmount, currency, language)}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onOpenContribute(goal)}
                    className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 whitespace-nowrap shrink-0 transition-colors hover:border-teal-700/40 hover:bg-teal-50/50 hover:text-teal-800"
                  >
                    + {t.actions.contribute}
                  </button>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* Bottom: Recent Activity Ledger */}
      <section className="rounded-xl border border-slate-200 bg-white">
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <h2 className="font-display text-base font-semibold text-slate-900">
            {t.overview.recentActivity}
          </h2>
          <button
            type="button"
            onClick={() => onNavigate('transactions')}
            className="inline-flex items-center gap-1 text-xs font-medium text-teal-700 hover:text-teal-800 whitespace-nowrap shrink-0"
          >
            {t.overview.viewAll}
            <ArrowUpRight className="h-3.5 w-3.5" />
          </button>
        </div>

        {recentTransactions.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
            <p className="text-sm font-medium text-slate-900">{t.transactions.emptyTitle}</p>
            <p className="mt-1 max-w-sm text-xs text-slate-500">{t.transactions.emptyDesc}</p>
            <button
              type="button"
              onClick={onOpenNewTransaction}
              className="mt-4 rounded-lg bg-teal-700 px-4 py-2 text-xs font-medium text-white hover:bg-teal-800"
            >
              {t.actions.logFirstEntry}
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-100 text-xs font-medium text-slate-500">
                  <th className="px-6 py-3 font-medium">{t.transactions.date}</th>
                  <th className="px-4 py-3 font-medium">{t.transactions.description}</th>
                  <th className="px-4 py-3 font-medium">{t.transactions.categoryOrGoal}</th>
                  <th className="px-4 py-3 font-medium text-right">{t.transactions.amount}</th>
                  <th className="px-6 py-3 text-right font-medium sr-only">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {recentTransactions.map((tx) => {
                  const cat = categories.find((c) => c.id === tx.categoryId);
                  const goal = goals.find((g) => g.id === tx.goalId);
                  const label = cat
                    ? language === 'fr'
                      ? cat.nameFr
                      : cat.name
                    : goal
                    ? language === 'fr'
                      ? goal.nameFr
                      : goal.name
                    : t.transactions[tx.type];

                  return (
                    <tr key={tx.id} className="transition-colors hover:bg-slate-50/70">
                      <td className="px-6 py-3 font-mono text-xs text-slate-500 whitespace-nowrap tabular-nums">
                        {tx.date}
                      </td>
                      <td className="px-4 py-3 font-medium text-slate-900">{tx.description}</td>
                      <td className="px-4 py-3 text-xs text-slate-600 whitespace-nowrap">
                        {label} · {t.transactions[tx.type]}
                      </td>
                      <td
                        className={`px-4 py-3 text-right font-mono text-sm font-semibold whitespace-nowrap tabular-nums ${
                          tx.type === 'income'
                            ? 'text-emerald-700'
                            : tx.type === 'savings'
                            ? 'text-teal-700'
                            : 'text-slate-900'
                        }`}
                      >
                        {formatCurrency(
                          tx.type === 'income' ? tx.amount : -tx.amount,
                          currency,
                          language,
                          { showSign: true }
                        )}
                      </td>
                      <td className="px-6 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => onDeleteTransaction(tx.id)}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-400 transition-colors hover:bg-red-50 hover:text-red-600"
                          aria-label={`Delete ${tx.description}`}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};
