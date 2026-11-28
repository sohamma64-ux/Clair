import React, { useMemo, useState } from 'react';
import { Download, Search, Trash2 } from 'lucide-react';
import {
  BudgetCategory,
  CurrencyCode,
  Language,
  SavingsGoal,
  Transaction,
  TransactionType,
} from '../types/finance';
import { copy, formatCurrency } from '../utils/i18n';

interface TransactionsViewProps {
  language: Language;
  currency: CurrencyCode;
  categories: BudgetCategory[];
  goals: SavingsGoal[];
  transactions: Transaction[];
  onDeleteTransaction: (id: string) => void;
  onOpenNewTransaction: () => void;
}

export const TransactionsView: React.FC<TransactionsViewProps> = ({
  language,
  currency,
  categories,
  goals,
  transactions,
  onDeleteTransaction,
  onOpenNewTransaction,
}) => {
  const t = copy[language];
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | TransactionType>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');

  const filtered = useMemo(() => {
    return [...transactions]
      .filter((tx) => {
        if (typeFilter !== 'all' && tx.type !== typeFilter) return false;
        if (categoryFilter !== 'all' && tx.categoryId !== categoryFilter) return false;
        if (search.trim()) {
          const q = search.toLowerCase();
          if (!tx.description.toLowerCase().includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [transactions, typeFilter, categoryFilter, search]);

  const handleExportCsv = () => {
    const header = ['Date', 'Type', 'Description', 'Category/Vault', 'Amount'];
    const rows = filtered.map((tx) => {
      const cat = categories.find((c) => c.id === tx.categoryId);
      const goal = goals.find((g) => g.id === tx.goalId);
      const label = cat ? cat.name : goal ? goal.name : tx.type;
      return [
        tx.date,
        tx.type,
        `"${tx.description.replace(/"/g, '""')}"`,
        `"${label.replace(/"/g, '""')}"`,
        tx.type === 'income' ? tx.amount : -tx.amount,
      ].join(',');
    });
    const csv = [header.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `clair-transactions-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-semibold text-slate-900">
            {t.transactions.title}
          </h2>
          <p className="mt-1 text-sm text-slate-500">{t.transactions.subtitle}</p>
        </div>

        <button
          type="button"
          onClick={handleExportCsv}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 whitespace-nowrap shrink-0 transition-colors hover:bg-slate-50"
        >
          <Download className="h-3.5 w-3.5" />
          {t.actions.exportCsv}
        </button>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t.transactions.searchPlaceholder}
              className="w-56 rounded-lg border border-slate-200 bg-slate-50 py-1.5 pl-8 pr-3 text-xs text-slate-900 focus:border-teal-700 focus:bg-white focus:outline-none"
            />
          </div>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            aria-label={t.transactions.allCategories}
            className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs text-slate-700 focus:border-teal-700 focus:bg-white focus:outline-none"
          >
            <option value="all">{t.transactions.allCategories}</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {language === 'fr' ? cat.nameFr : cat.name}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1">
          {(['all', 'expense', 'income', 'savings'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setTypeFilter(tab)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                typeFilter === tab
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab === 'all' ? t.transactions.allTypes : t.transactions[tab]}
            </button>
          ))}
        </div>
      </div>

      {/* Ledger Table */}
      <section className="rounded-xl border border-slate-200 bg-white">
        {filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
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
                  <th className="px-4 py-3 font-medium">{t.transactions.type}</th>
                  <th className="px-4 py-3 font-medium text-right">{t.transactions.amount}</th>
                  <th className="px-6 py-3 text-right font-medium sr-only">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((tx) => {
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
                    : '—';

                  return (
                    <tr key={tx.id} className="transition-colors hover:bg-slate-50/70">
                      <td className="px-6 py-3 font-mono text-xs text-slate-500 whitespace-nowrap tabular-nums">
                        {tx.date}
                      </td>
                      <td className="px-4 py-3 font-medium text-slate-900">{tx.description}</td>
                      <td className="px-4 py-3 text-xs text-slate-600 whitespace-nowrap">
                        {label}
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-500 whitespace-nowrap">
                        {t.transactions[tx.type]}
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
