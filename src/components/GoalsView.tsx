import React, { useMemo, useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { CurrencyCode, Language, SavingsGoal } from '../types/finance';
import { copy, formatCurrency, formatPercent } from '../utils/i18n';
import { DonutSegment, MultiDonutChart, RingDonut } from './DonutChart';

interface GoalsViewProps {
  language: Language;
  currency: CurrencyCode;
  goals: SavingsGoal[];
  onOpenNewGoal: () => void;
  onEditGoal: (goal: SavingsGoal) => void;
  onContributeGoal: (goal: SavingsGoal) => void;
  onDeleteGoal: (goalId: string) => void;
}

export const GoalsView: React.FC<GoalsViewProps> = ({
  language,
  currency,
  goals,
  onOpenNewGoal,
  onEditGoal,
  onContributeGoal,
  onDeleteGoal,
}) => {
  const t = copy[language];
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  const totals = useMemo(() => {
    const saved = goals.reduce((s, g) => s + g.currentAmount, 0);
    const target = goals.reduce((s, g) => s + g.targetAmount, 0);
    const overallPct = target > 0 ? (saved / target) * 100 : 0;
    return { saved, target, overallPct };
  }, [goals]);

  const distributionSegments: DonutSegment[] = useMemo(() => {
    return goals.map((g) => ({
      id: g.id,
      label: language === 'fr' ? g.nameFr : g.name,
      value: g.currentAmount,
      color: g.color,
      formattedValue: formatCurrency(g.currentAmount, currency, language),
    }));
  }, [goals, language, currency]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-semibold text-slate-900">
            {t.goals.title}
          </h2>
          <p className="mt-1 text-sm text-slate-500">{t.goals.subtitle}</p>
        </div>
        <button
          type="button"
          onClick={onOpenNewGoal}
          className="inline-flex items-center gap-1.5 rounded-lg bg-teal-700 px-4 py-2 text-xs font-medium text-white whitespace-nowrap shrink-0 transition-colors hover:bg-teal-800"
        >
          <Plus className="h-3.5 w-3.5" />
          {t.actions.newGoal}
        </button>
      </div>

      {/* Savings Distribution Multi-Donut Panel */}
      <section className="rounded-xl border border-slate-200 bg-white p-6">
        <div className="flex flex-col items-center gap-8 md:flex-row">
          <MultiDonutChart
            segments={distributionSegments}
            size={220}
            strokeWidth={28}
            activeId={hoveredId}
            onHover={setHoveredId}
            centerLabel={t.goals.totalSaved}
            centerValue={formatCurrency(totals.saved, currency, language)}
            centerPercent={`${formatPercent(totals.overallPct)} ${t.goals.ofTarget}`}
          />

          <div className="w-full flex-1">
            <div className="flex items-baseline justify-between border-b border-slate-100 pb-3">
              <h3 className="font-display text-sm font-semibold text-slate-900">
                {t.goals.distribution}
              </h3>
              <span className="font-mono text-xs text-slate-500 tabular-nums">
                {formatCurrency(totals.saved, currency, language)} /{' '}
                {formatCurrency(totals.target, currency, language)}
              </span>
            </div>

            <div className="mt-3 divide-y divide-slate-100">
              {goals.map((g) => {
                const share =
                  totals.saved > 0 ? (g.currentAmount / totals.saved) * 100 : 0;
                return (
                  <div
                    key={g.id}
                    onMouseEnter={() => setHoveredId(g.id)}
                    onMouseLeave={() => setHoveredId(null)}
                    className={`flex items-center justify-between gap-4 py-2.5 transition-opacity ${
                      hoveredId && hoveredId !== g.id ? 'opacity-45' : 'opacity-100'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-[2px]"
                        style={{ backgroundColor: g.color }}
                        aria-hidden="true"
                      />
                      <span className="truncate text-sm font-medium text-slate-900">
                        {language === 'fr' ? g.nameFr : g.name}
                      </span>
                    </div>
                    <div className="flex items-center gap-3 shrink-0 font-mono text-xs tabular-nums">
                      <span className="font-semibold text-slate-900">
                        {formatCurrency(g.currentAmount, currency, language)}
                      </span>
                      <span className="w-14 text-right font-semibold text-teal-700">
                        {formatPercent(share, 1)}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Individual Vault Cards with Ring Donuts */}
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        {goals.map((goal) => {
          const pct =
            goal.targetAmount > 0
              ? (goal.currentAmount / goal.targetAmount) * 100
              : 0;
          const remaining = Math.max(0, goal.targetAmount - goal.currentAmount);

          return (
            <article
              key={goal.id}
              className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-6"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-center gap-4 min-w-0">
                  <RingDonut
                    percentage={pct}
                    size={84}
                    strokeWidth={8}
                    color={goal.color}
                    centerLabel={`${Math.round(pct)}%`}
                    textSizeClass="text-sm"
                  />
                  <div className="min-w-0">
                    <h3 className="truncate font-display text-base font-semibold text-slate-900">
                      {language === 'fr' ? goal.nameFr : goal.name}
                    </h3>
                    <p className="mt-1 font-mono text-xs text-slate-600 tabular-nums">
                      {formatCurrency(goal.currentAmount, currency, language)} /{' '}
                      {formatCurrency(goal.targetAmount, currency, language)}
                    </p>
                    <p className="mt-1 text-xs text-slate-500 tabular-nums">
                      {remaining === 0 ? (
                        <span className="font-medium text-emerald-700">
                          {t.goals.completed}
                        </span>
                      ) : (
                        <>
                          {formatCurrency(remaining, currency, language)}{' '}
                          {t.goals.remainingToGoal}
                        </>
                      )}
                      <span className="mx-1.5 text-slate-300" aria-hidden="true">
                        ·
                      </span>
                      {t.goals.targetDate} {goal.targetDate}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => onEditGoal(goal)}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                    aria-label={`Edit ${goal.name}`}
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                  {goals.length > 1 && (
                    <button
                      type="button"
                      onClick={() => onDeleteGoal(goal.id)}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-400 hover:bg-red-50 hover:text-red-600"
                      aria-label={`Delete ${goal.name}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>

              <div className="mt-5 flex items-center justify-end border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={() => onContributeGoal(goal)}
                  className="rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-medium text-slate-800 transition-colors hover:border-teal-700/40 hover:bg-teal-50/50 hover:text-teal-800"
                >
                  + {t.actions.contribute}
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
};
