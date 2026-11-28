import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import {
  BudgetCategory,
  BudgetGroup,
  CurrencyCode,
  Language,
  SavingsGoal,
  Transaction,
  TransactionType,
} from '../types/finance';
import { copy, formatCurrency } from '../utils/i18n';

const PALETTE = [
  '#0F766E',
  '#0F172A',
  '#2563EB',
  '#D97706',
  '#4F46E5',
  '#059669',
  '#BE123C',
  '#0284C7',
];

interface ModalShellProps {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}

const ModalShell: React.FC<ModalShellProps> = ({ title, onClose, children }) => {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-[2px]"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-100 pb-4">
          <h2 className="font-display text-lg font-semibold text-slate-900">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700"
            aria-label="Close"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="mt-5">{children}</div>
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* Transaction Modal                                                          */
/* -------------------------------------------------------------------------- */

interface TransactionModalProps {
  language: Language;
  currency: CurrencyCode;
  categories: BudgetCategory[];
  goals: SavingsGoal[];
  defaultMonth: string;
  onClose: () => void;
  onSubmit: (tx: Omit<Transaction, 'id'>) => void;
}

export const TransactionModal: React.FC<TransactionModalProps> = ({
  language,
  currency,
  categories,
  goals,
  defaultMonth,
  onClose,
  onSubmit,
}) => {
  const t = copy[language];
  const initialDate =
    defaultMonth === 'all' ? '2026-11-28' : `${defaultMonth}-15`;

  const [type, setType] = useState<TransactionType>('expense');
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [date, setDate] = useState(initialDate);
  const [categoryId, setCategoryId] = useState(categories[0]?.id ?? '');
  const [goalId, setGoalId] = useState(goals[0]?.id ?? '');
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const numeric = parseFloat(amount);
    if (!Number.isFinite(numeric) || numeric <= 0) {
      setError(language === 'fr' ? 'Entrez un montant valide.' : 'Enter a valid amount.');
      return;
    }
    if (!description.trim()) {
      setError(language === 'fr' ? 'Ajoutez un libellé.' : 'Enter a description.');
      return;
    }
    onSubmit({
      type,
      amount: numeric,
      description: description.trim(),
      date,
      categoryId: type === 'expense' ? categoryId : undefined,
      goalId: type === 'savings' ? goalId : undefined,
    });
    onClose();
  };

  return (
    <ModalShell title={t.modals.logTitle} onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1.5">
            {t.modals.typeLabel}
          </label>
          <div className="grid grid-cols-3 gap-1 rounded-lg bg-slate-100 p-1">
            {(['expense', 'income', 'savings'] as TransactionType[]).map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => setType(item)}
                className={`rounded-md px-3 py-2 text-xs font-medium whitespace-nowrap transition-colors ${
                  type === item
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {t.transactions[item]}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="tx-amount" className="block text-xs font-medium text-slate-600 mb-1.5">
              {t.modals.amountLabel} ({currency === 'EUR' ? '€' : '$'})
            </label>
            <input
              id="tx-amount"
              type="number"
              step="0.01"
              min="0.01"
              placeholder="120.00"
              value={amount}
              onChange={(e) => {
                setAmount(e.target.value);
                setError('');
              }}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-sm text-slate-900 tabular-nums focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/15"
              autoFocus
            />
          </div>
          <div>
            <label htmlFor="tx-date" className="block text-xs font-medium text-slate-600 mb-1.5">
              {t.modals.dateLabel}
            </label>
            <input
              id="tx-date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-sm text-slate-900 tabular-nums focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/15"
            />
          </div>
        </div>

        <div>
          <label htmlFor="tx-desc" className="block text-xs font-medium text-slate-600 mb-1.5">
            {t.modals.descriptionLabel}
          </label>
          <input
            id="tx-desc"
            type="text"
            placeholder={
              type === 'income'
                ? 'Salary, Freelance...'
                : type === 'savings'
                ? 'Monthly vault transfer...'
                : 'Supermarket, Transit...'
            }
            value={description}
            onChange={(e) => {
              setDescription(e.target.value);
              setError('');
            }}
            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/15"
          />
        </div>

        {type === 'expense' && (
          <div>
            <label htmlFor="tx-cat" className="block text-xs font-medium text-slate-600 mb-1.5">
              {t.modals.categoryLabel}
            </label>
            <select
              id="tx-cat"
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/15"
            >
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {language === 'fr' ? cat.nameFr : cat.name}
                </option>
              ))}
            </select>
          </div>
        )}

        {type === 'savings' && (
          <div>
            <label htmlFor="tx-goal" className="block text-xs font-medium text-slate-600 mb-1.5">
              {t.modals.goalLabel}
            </label>
            <select
              id="tx-goal"
              value={goalId}
              onChange={(e) => setGoalId(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/15"
            >
              {goals.map((g) => (
                <option key={g.id} value={g.id}>
                  {language === 'fr' ? g.nameFr : g.name}
                </option>
              ))}
            </select>
          </div>
        )}

        {error && <p className="text-xs font-medium text-red-600">{error}</p>}

        <div className="flex items-center justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50"
          >
            {t.actions.cancel}
          </button>
          <button
            type="submit"
            className="rounded-lg bg-teal-700 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-teal-800"
          >
            {t.actions.save}
          </button>
        </div>
      </form>
    </ModalShell>
  );
};

/* -------------------------------------------------------------------------- */
/* Goal Modal (Create / Edit)                                                 */
/* -------------------------------------------------------------------------- */

interface GoalModalProps {
  language: Language;
  currency: CurrencyCode;
  existing?: SavingsGoal | null;
  onClose: () => void;
  onSubmit: (goal: Omit<SavingsGoal, 'id'>, existingId?: string) => void;
}

export const GoalModal: React.FC<GoalModalProps> = ({
  language,
  currency,
  existing,
  onClose,
  onSubmit,
}) => {
  const t = copy[language];
  const [name, setName] = useState(
    existing ? (language === 'fr' ? existing.nameFr : existing.name) : ''
  );
  const [targetAmount, setTargetAmount] = useState(
    existing ? String(existing.targetAmount) : ''
  );
  const [currentAmount, setCurrentAmount] = useState(
    existing ? String(existing.currentAmount) : '0'
  );
  const [targetDate, setTargetDate] = useState(existing?.targetDate ?? '2027-12-01');
  const [color, setColor] = useState(existing?.color ?? PALETTE[0]);
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const target = parseFloat(targetAmount);
    const current = parseFloat(currentAmount || '0');
    if (!name.trim()) {
      setError(language === 'fr' ? 'Nom requis.' : 'Name is required.');
      return;
    }
    if (!Number.isFinite(target) || target <= 0) {
      setError(language === 'fr' ? 'Montant cible invalide.' : 'Enter a valid target amount.');
      return;
    }
    onSubmit(
      {
        name: name.trim(),
        nameFr: name.trim(),
        targetAmount: target,
        currentAmount: Number.isFinite(current) && current >= 0 ? current : 0,
        targetDate,
        color,
      },
      existing?.id
    );
    onClose();
  };

  return (
    <ModalShell
      title={existing ? t.modals.editGoalTitle : t.modals.goalTitle}
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="goal-name" className="block text-xs font-medium text-slate-600 mb-1.5">
            {t.modals.goalName}
          </label>
          <input
            id="goal-name"
            type="text"
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              setError('');
            }}
            placeholder="Emergency Fund, Car, Travel..."
            className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/15"
            autoFocus
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="goal-target" className="block text-xs font-medium text-slate-600 mb-1.5">
              {t.modals.goalTarget} ({currency === 'EUR' ? '€' : '$'})
            </label>
            <input
              id="goal-target"
              type="number"
              min="1"
              step="1"
              value={targetAmount}
              onChange={(e) => {
                setTargetAmount(e.target.value);
                setError('');
              }}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-sm text-slate-900 tabular-nums focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/15"
            />
          </div>
          <div>
            <label htmlFor="goal-current" className="block text-xs font-medium text-slate-600 mb-1.5">
              {t.modals.goalCurrent} ({currency === 'EUR' ? '€' : '$'})
            </label>
            <input
              id="goal-current"
              type="number"
              min="0"
              step="1"
              value={currentAmount}
              onChange={(e) => setCurrentAmount(e.target.value)}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-sm text-slate-900 tabular-nums focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/15"
            />
          </div>
        </div>

        <div>
          <label htmlFor="goal-date" className="block text-xs font-medium text-slate-600 mb-1.5">
            {t.modals.goalDate}
          </label>
          <input
            id="goal-date"
            type="date"
            value={targetDate}
            onChange={(e) => setTargetDate(e.target.value)}
            className="w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-sm text-slate-900 tabular-nums focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/15"
          />
        </div>

        <div>
          <span className="block text-xs font-medium text-slate-600 mb-2">
            {t.modals.colorLabel}
          </span>
          <div className="flex items-center gap-2">
            {PALETTE.map((swatch) => (
              <button
                key={swatch}
                type="button"
                onClick={() => setColor(swatch)}
                className={`h-7 w-7 rounded-md transition-transform ${
                  color === swatch ? 'ring-2 ring-slate-900 ring-offset-2 scale-105' : 'opacity-80 hover:opacity-100'
                }`}
                style={{ backgroundColor: swatch }}
                aria-label={`Select color ${swatch}`}
              />
            ))}
          </div>
        </div>

        {error && <p className="text-xs font-medium text-red-600">{error}</p>}

        <div className="flex items-center justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            {t.actions.cancel}
          </button>
          <button
            type="submit"
            className="rounded-lg bg-teal-700 px-4 py-2 text-sm font-medium text-white hover:bg-teal-800"
          >
            {t.actions.save}
          </button>
        </div>
      </form>
    </ModalShell>
  );
};

/* -------------------------------------------------------------------------- */
/* Contribute Modal                                                           */
/* -------------------------------------------------------------------------- */

interface ContributeModalProps {
  language: Language;
  currency: CurrencyCode;
  goal: SavingsGoal;
  onClose: () => void;
  onContribute: (goalId: string, amount: number) => void;
}

export const ContributeModal: React.FC<ContributeModalProps> = ({
  language,
  currency,
  goal,
  onClose,
  onContribute,
}) => {
  const t = copy[language];
  const [amount, setAmount] = useState('200');
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const numeric = parseFloat(amount);
    if (!Number.isFinite(numeric) || numeric <= 0) {
      setError(language === 'fr' ? 'Entrez un montant positif.' : 'Enter a positive amount.');
      return;
    }
    onContribute(goal.id, numeric);
    onClose();
  };

  return (
    <ModalShell title={t.modals.contributeTitle} onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-3">
          <div className="text-sm font-semibold text-slate-900">
            {language === 'fr' ? goal.nameFr : goal.name}
          </div>
          <div className="mt-1 font-mono text-xs text-slate-600 tabular-nums">
            {formatCurrency(goal.currentAmount, currency, language)} /{' '}
            {formatCurrency(goal.targetAmount, currency, language)}
          </div>
        </div>

        <div>
          <label htmlFor="contrib-amount" className="block text-xs font-medium text-slate-600 mb-1.5">
            {t.modals.contributeAmount} ({currency === 'EUR' ? '€' : '$'})
          </label>
          <input
            id="contrib-amount"
            type="number"
            min="1"
            step="1"
            value={amount}
            onChange={(e) => {
              setAmount(e.target.value);
              setError('');
            }}
            className="w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-sm text-slate-900 tabular-nums focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/15"
            autoFocus
          />
        </div>

        <div className="flex items-center gap-2">
          {[50, 100, 250, 500].map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => setAmount(String(preset))}
              className="rounded-md border border-slate-200 px-2.5 py-1.5 font-mono text-xs font-medium text-slate-700 hover:bg-slate-100 tabular-nums"
            >
              +{formatCurrency(preset, currency, language)}
            </button>
          ))}
        </div>

        {error && <p className="text-xs font-medium text-red-600">{error}</p>}

        <div className="flex items-center justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            {t.actions.cancel}
          </button>
          <button
            type="submit"
            className="rounded-lg bg-teal-700 px-4 py-2 text-sm font-medium text-white hover:bg-teal-800"
          >
            {t.actions.contribute}
          </button>
        </div>
      </form>
    </ModalShell>
  );
};

/* -------------------------------------------------------------------------- */
/* Category Modal                                                             */
/* -------------------------------------------------------------------------- */

interface CategoryModalProps {
  language: Language;
  currency: CurrencyCode;
  onClose: () => void;
  onSubmit: (category: Omit<BudgetCategory, 'id'>) => void;
}

export const CategoryModal: React.FC<CategoryModalProps> = ({
  language,
  currency,
  onClose,
  onSubmit,
}) => {
  const t = copy[language];
  const [name, setName] = useState('');
  const [monthlyLimit, setMonthlyLimit] = useState('250');
  const [group, setGroup] = useState<BudgetGroup>('wants');
  const [color, setColor] = useState(PALETTE[2]);
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const limit = parseFloat(monthlyLimit);
    if (!name.trim()) {
      setError(language === 'fr' ? 'Nom requis.' : 'Name is required.');
      return;
    }
    if (!Number.isFinite(limit) || limit <= 0) {
      setError(language === 'fr' ? 'Plafond invalide.' : 'Enter a valid monthly cap.');
      return;
    }
    onSubmit({
      name: name.trim(),
      nameFr: name.trim(),
      monthlyLimit: limit,
      group,
      color,
    });
    onClose();
  };

  return (
    <ModalShell title={t.modals.categoryTitle} onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="cat-name" className="block text-xs font-medium text-slate-600 mb-1.5">
            {t.modals.categoryName}
          </label>
          <input
            id="cat-name"
            type="text"
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              setError('');
            }}
            placeholder="Education, Pets, Gifts..."
            className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/15"
            autoFocus
          />
        </div>

        <div>
          <label htmlFor="cat-limit" className="block text-xs font-medium text-slate-600 mb-1.5">
            {t.modals.categoryLimit} ({currency === 'EUR' ? '€' : '$'})
          </label>
          <input
            id="cat-limit"
            type="number"
            min="1"
            step="10"
            value={monthlyLimit}
            onChange={(e) => {
              setMonthlyLimit(e.target.value);
              setError('');
            }}
            className="w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-sm text-slate-900 tabular-nums focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/15"
          />
        </div>

        <div>
          <span className="block text-xs font-medium text-slate-600 mb-1.5">
            {t.modals.categoryGroup}
          </span>
          <div className="grid grid-cols-2 gap-1 rounded-lg bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => setGroup('needs')}
              className={`rounded-md px-3 py-2 text-xs font-medium transition-colors ${
                group === 'needs' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
              }`}
            >
              {t.overview.needs}
            </button>
            <button
              type="button"
              onClick={() => setGroup('wants')}
              className={`rounded-md px-3 py-2 text-xs font-medium transition-colors ${
                group === 'wants' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
              }`}
            >
              {t.overview.wants}
            </button>
          </div>
        </div>

        <div>
          <span className="block text-xs font-medium text-slate-600 mb-2">
            {t.modals.colorLabel}
          </span>
          <div className="flex items-center gap-2">
            {PALETTE.map((swatch) => (
              <button
                key={swatch}
                type="button"
                onClick={() => setColor(swatch)}
                className={`h-7 w-7 rounded-md transition-transform ${
                  color === swatch ? 'ring-2 ring-slate-900 ring-offset-2 scale-105' : 'opacity-80 hover:opacity-100'
                }`}
                style={{ backgroundColor: swatch }}
                aria-label={`Select color ${swatch}`}
              />
            ))}
          </div>
        </div>

        {error && <p className="text-xs font-medium text-red-600">{error}</p>}

        <div className="flex items-center justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            {t.actions.cancel}
          </button>
          <button
            type="submit"
            className="rounded-lg bg-teal-700 px-4 py-2 text-sm font-medium text-white hover:bg-teal-800"
          >
            {t.actions.save}
          </button>
        </div>
      </form>
    </ModalShell>
  );
};
