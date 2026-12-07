import { FormEvent, useState } from 'react';
import { Check, X } from 'lucide-react';
import {
  CATEGORIES,
  ExpenseCategory,
  TravelExpense,
  formatCOP,
  formatCOPDigitsLive,
  formatIsoDateSpanish,
  getTodayIsoDate,
} from '../data/travelBudget';
import { CategoryIcon } from './CategoryIcon';

interface ExpenseFormModalProps {
  initialExpense?: TravelExpense | null;
  onClose: () => void;
  onSaveExpense: (expense: TravelExpense) => void;
}

const QUICK_AMOUNTS = [20000, 50000, 100000, 150000];

export function ExpenseFormModal({
  initialExpense = null,
  onClose,
  onSaveExpense,
}: ExpenseFormModalProps) {
  const isEditing = Boolean(initialExpense);
  const [amountRaw, setAmountRaw] = useState(
    initialExpense ? String(initialExpense.amount) : ''
  );
  const [category, setCategory] = useState<ExpenseCategory>(
    initialExpense?.category ?? 'Alimentación'
  );
  const [description, setDescription] = useState(
    initialExpense?.description ?? ''
  );
  const [isoDate, setIsoDate] = useState(
    initialExpense?.isoDate ?? getTodayIsoDate()
  );
  const [errors, setErrors] = useState<{
    amount?: string;
    description?: string;
    isoDate?: string;
  }>({});

  const parsedAmount = amountRaw ? Number(amountRaw) : 0;
  const formattedLive = formatCOPDigitsLive(amountRaw);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const nextErrors: typeof errors = {};

    if (!amountRaw || Number.isNaN(parsedAmount) || parsedAmount <= 0) {
      nextErrors.amount = 'Ingresa un monto válido mayor a $0 COP.';
    } else if (parsedAmount > 50000000) {
      nextErrors.amount = 'El monto supera el límite máximo permitido.';
    }

    const trimmedDesc = description.trim();
    if (trimmedDesc.length < 3) {
      nextErrors.description = 'Escribe una descripción breve (mínimo 3 caracteres).';
    }

    if (!isoDate || !/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) {
      nextErrors.isoDate = 'Selecciona una fecha válida.';
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    const { day, dateLabel, fullDate } = formatIsoDateSpanish(isoDate);
    const savedExpense: TravelExpense = {
      id: initialExpense?.id ?? `mov-${Date.now().toString().slice(-5)}`,
      type: 'expense',
      day,
      dateLabel,
      fullDate,
      isoDate,
      category,
      description: trimmedDesc,
      amount: parsedAmount,
    };

    onSaveExpense(savedExpense);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="nuevo-gasto-title"
    >
      <div className="w-full max-w-lg rounded-2xl border border-white/10 bg-[#131A2B] shadow-[0_24px_64px_rgba(0,0,0,0.5)]">
        <div className="flex items-start justify-between gap-4 border-b border-white/10 px-6 py-5">
          <div>
            <h2
              id="nuevo-gasto-title"
              className="font-display text-lg font-bold tracking-tight text-white"
            >
              {isEditing ? 'Editar gasto' : 'Registrar nuevo gasto'}
            </h2>
            <p className="mt-0.5 text-xs text-slate-400">
              {isEditing
                ? 'Actualiza el monto, categoría, descripción o fecha del gasto'
                : 'Registra tu pago en menos de 30 segundos'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar formulario"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-slate-400 transition-colors hover:bg-white/10 hover:text-white"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate className="space-y-5 p-6">
          <div>
            <div className="flex items-baseline justify-between gap-2">
              <label
                htmlFor="expense-amount"
                className="text-sm font-semibold text-slate-100"
              >
                Monto pagado (COP)
              </label>
              {parsedAmount > 0 && (
                <span className="font-mono text-xs font-semibold text-[#9B87FF] tabular-nums">
                  {formatCOP(parsedAmount)}
                </span>
              )}
            </div>

            <div className="relative mt-2">
              <input
                id="expense-amount"
                type="text"
                inputMode="numeric"
                autoFocus
                value={formattedLive}
                onChange={(e) => {
                  setAmountRaw(e.target.value.replace(/[^\d]/g, ''));
                  if (errors.amount) {
                    setErrors((prev) => ({ ...prev, amount: undefined }));
                  }
                }}
                placeholder="$45.000"
                className={`h-12 w-full rounded-xl border bg-[#0D1322] pl-4 pr-16 font-mono text-lg font-bold text-white placeholder:font-normal placeholder:text-slate-500 focus:outline-none focus:ring-2 ${
                  errors.amount
                    ? 'border-rose-500/70 focus:border-rose-500 focus:ring-rose-500/25'
                    : 'border-white/10 focus:border-[#5B3DF5] focus:ring-[#5B3DF5]/30'
                }`}
              />
              <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-semibold text-slate-400">
                COP
              </span>
            </div>

            <div className="mt-2 flex flex-wrap gap-1.5">
              {QUICK_AMOUNTS.map((quick) => (
                <button
                  key={quick}
                  type="button"
                  onClick={() => {
                    setAmountRaw(String(quick));
                    if (errors.amount) {
                      setErrors((prev) => ({ ...prev, amount: undefined }));
                    }
                  }}
                  className="rounded-lg border border-white/10 bg-[#1B243B] px-2.5 py-1 font-mono text-xs font-medium text-slate-300 transition-colors hover:border-[#5B3DF5] hover:bg-[#5B3DF5]/20 hover:text-white"
                >
                  {formatCOPDigitsLive(String(quick))}
                </button>
              ))}
            </div>

            {errors.amount && (
              <p className="mt-1.5 text-xs font-medium text-rose-400">
                {errors.amount}
              </p>
            )}
          </div>

          <div>
            <span className="block text-sm font-semibold text-slate-100">
              Categoría
            </span>
            <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
              {CATEGORIES.map((cat) => {
                const isSelected = category === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategory(cat)}
                    className={`flex min-h-[44px] items-center justify-between gap-2.5 rounded-xl border px-3 py-2 text-left text-xs font-semibold transition-colors ${
                      isSelected
                        ? 'border-[#5B3DF5] bg-[#5B3DF5]/20 text-white'
                        : 'border-white/10 bg-[#0D1322] text-slate-300 hover:bg-white/5'
                    }`}
                  >
                    <span className="flex min-w-0 items-center gap-2.5">
                      <CategoryIcon category={cat} size="sm" />
                      <span className="truncate">{cat}</span>
                    </span>
                    {isSelected && (
                      <Check
                        className="h-4 w-4 shrink-0 text-[#9B87FF]"
                        aria-hidden="true"
                      />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-12">
            <div className="sm:col-span-7">
              <label
                htmlFor="expense-description"
                className="block text-sm font-semibold text-slate-100"
              >
                Descripción breve
              </label>
              <input
                id="expense-description"
                type="text"
                maxLength={65}
                value={description}
                onChange={(e) => {
                  setDescription(e.target.value);
                  if (errors.description) {
                    setErrors((prev) => ({ ...prev, description: undefined }));
                  }
                }}
                placeholder="Ej. Almuerzo típico en el centro"
                className={`mt-1.5 h-11 w-full rounded-xl border bg-[#0D1322] px-3.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 ${
                  errors.description
                    ? 'border-rose-500/70 focus:border-rose-500 focus:ring-rose-500/25'
                    : 'border-white/10 focus:border-[#5B3DF5] focus:ring-[#5B3DF5]/30'
                }`}
              />
              {errors.description && (
                <p className="mt-1 text-xs font-medium text-rose-400">
                  {errors.description}
                </p>
              )}
            </div>

            <div className="sm:col-span-5">
              <label
                htmlFor="expense-date"
                className="block text-sm font-semibold text-slate-100"
              >
                Fecha
              </label>
              <input
                id="expense-date"
                type="date"
                value={isoDate}
                onChange={(e) => {
                  setIsoDate(e.target.value);
                  if (errors.isoDate) {
                    setErrors((prev) => ({ ...prev, isoDate: undefined }));
                  }
                }}
                className={`mt-1.5 h-11 w-full rounded-xl border bg-[#0D1322] px-3 text-sm text-white focus:outline-none focus:ring-2 ${
                  errors.isoDate
                    ? 'border-rose-500/70 focus:border-rose-500 focus:ring-rose-500/25'
                    : 'border-white/10 focus:border-[#5B3DF5] focus:ring-[#5B3DF5]/30'
                }`}
              />
              {errors.isoDate && (
                <p className="mt-1 text-xs font-medium text-rose-400">
                  {errors.isoDate}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center justify-end gap-2.5 border-t border-white/10 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="inline-flex min-h-[42px] items-center justify-center rounded-xl bg-slate-800 px-4 py-2 text-sm font-semibold text-slate-200 transition-colors hover:bg-slate-700"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl bg-[#5B3DF5] px-5 py-2 text-sm font-semibold text-white shadow-[0_8px_20px_rgba(91,61,245,0.35)] transition-all hover:bg-[#4B2EE0] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5B3DF5]"
            >
              <Check className="h-4 w-4" aria-hidden="true" />
              <span>Guardar gasto</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
