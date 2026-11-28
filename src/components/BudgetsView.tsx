import React, { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import {
  BudgetCategory,
  CurrencyCode,
  Language,
  Transaction,
} from '../types/finance';
import { copy, formatCurrency, formatPercent } from '../utils/i18n';
import { RingDonut } from './DonutChart';

interface BudgetsViewProps {
  language: Language;
  currency: CurrencyCode;
  categories: BudgetCategory[];
  transactions: Transaction[];
  selectedMonth: string;
  onUpdateCategoryLimit: (categoryId: string, newLimit: number) => void;
  onDeleteCategory: (categoryId: string) => void;
  onOpenNewCategory: () => void;
}

export const BudgetsView: React.FC<BudgetsViewProps> = ({
  language,
  currency,
  categories,
  transactions,
  selectedMonth,
  onUpdateCategoryLimit,
  onDeleteCategory,
  onOpenNewCategory,
}) => {
  const t = copy[language];
  const monthMultiplier = selectedMonth === 'all' ? 2 : 1;
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftLimit, setDraftLimit] = useState<string>('');

  const startEdit = (cat: BudgetCategory) => {
    setEditingId(cat.id);
    setDraftLimit(String(cat.monthlyLimit));
  };

  const commitEdit = (categoryId: string) => {
    const parsed = parseFloat(draftLimit);
    if (Number.isFinite(parsed) && parsed > 0) {
      onUpdateCategoryLimit(categoryId, parsed);
    }
    setEditingId(null);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-semibold text-slate-900">
            {t.budgets.title}
          </h2>
          <p className="mt-1 text-sm text-slate-500">{t.budgets.subtitle}</p>
        </div>
        <button
          type="button"
          onClick={onOpenNewCategory}
          className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-xs font-medium text-white whitespace-nowrap shrink-0 transition-colors hover:bg-slate-800"
        >
          <Plus className="h-3.5 w-3.5" />
          {t.actions.newCategory}
        </button>
      </div>

      {/* Category Donut Grid */}
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
        {categories.map((cat) => {
          const cap = cat.monthlyLimit * monthMultiplier;
          const spent = transactions
            .filter((tx) => tx.type === 'expense' && tx.categoryId === cat.id)
            .reduce((s, tx) => s + tx.amount, 0);
          const remaining = cap - spent;
          const pct = cap > 0 ? (spent / cap) * 100 : 0;
          const isOver = pct > 100;
          const isWarn = pct >= 85 && pct <= 100;
          const ringColor = isOver ? '#DC2626' : isWarn ? '#D97706' : cat.color;

          return (
            <article
              key={cat.id}
              className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-6"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-[2px]"
                      style={{ backgroundColor: cat.color }}
                      aria-hidden="true"
                    />
                    <h3 className="truncate font-display text-base font-semibold text-slate-900">
                      {language === 'fr' ? cat.nameFr : cat.name}
                    </h3>
                  </div>
                  <p className="mt-1 text-xs text-slate-500">
                    {cat.group === 'needs' ? t.overview.needs : t.overview.wants}
                    <span className="mx-1.5 text-slate-300" aria-hidden="true">
                      ·
                    </span>
                    <span
                      className={
                        isOver
                          ? 'font-medium text-red-600'
                          : isWarn
                          ? 'font-medium text-amber-700'
                          : 'font-medium text-emerald-700'
                      }
                    >
                      {isOver
                        ? t.budgets.over
                        : isWarn
                        ? t.budgets.warning
                        : t.budgets.safe}
                    </span>
                  </p>
                </div>

                {categories.length > 1 && (
                  <button
                    type="button"
                    onClick={() => onDeleteCategory(cat.id)}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-400 transition-colors hover:bg-red-50 hover:text-red-600"
                    aria-label={`Delete ${cat.name}`}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              {/* Center Ring Donut */}
              <div className="my-6 flex items-center justify-center">
                <RingDonut
                  percentage={pct}
                  size={128}
                  strokeWidth={12}
                  color={ringColor}
                  centerLabel={formatPercent(pct, 0)}
                  centerSublabel={t.overview.used}
                  textSizeClass="text-xl"
                />
              </div>

              {/* Metrics Breakdown & Inline Cap Editor */}
              <div className="space-y-3 border-t border-slate-100 pt-4 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">{t.budgets.spent}</span>
                  <span className="font-mono font-semibold text-slate-900 tabular-nums">
                    {formatCurrency(spent, currency, language)}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">
                    {remaining < 0 ? t.budgets.exceeded : t.budgets.remaining}
                  </span>
                  <span
                    className={`font-mono font-semibold tabular-nums ${
                      remaining < 0 ? 'text-red-600' : 'text-teal-700'
                    }`}
                  >
                    {formatCurrency(Math.abs(remaining), currency, language)}
                  </span>
                </div>
                <div className="flex items-center justify-between pt-1">
                  <span className="text-slate-500">{t.budgets.allocated}</span>
                  {editingId === cat.id ? (
                    <div className="flex items-center gap-1.5">
                      <input
                        type="number"
                        min="1"
                        step="10"
                        value={draftLimit}
                        onChange={(e) => setDraftLimit(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') commitEdit(cat.id);
                          if (e.key === 'Escape') setEditingId(null);
                        }}
                        className="w-24 rounded border border-teal-700 px-2 py-1 text-right font-mono text-xs text-slate-900 tabular-nums focus:outline-none"
                        autoFocus
                      />
                      <button
                        type="button"
                        onClick={() => commitEdit(cat.id)}
                        className="rounded bg-teal-700 px-2 py-1 text-xs font-medium text-white hover:bg-teal-800"
                      >
                        {t.actions.save}
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => startEdit(cat)}
                      className="font-mono font-semibold text-slate-900 underline decoration-slate-300 underline-offset-4 hover:decoration-teal-700 tabular-nums"
                      title={t.budgets.adjustCap}
                    >
                      {formatCurrency(cat.monthlyLimit, currency, language)}
                    </button>
                  )}
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
};
