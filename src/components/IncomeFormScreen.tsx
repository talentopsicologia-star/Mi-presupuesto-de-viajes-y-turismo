import { FormEvent, useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  FileText,
  Landmark,
  Loader2,
  Tag,
  Wallet,
} from 'lucide-react';
import {
  INCOME_CATEGORIES,
  IncomeCategory,
  PAYMENT_METHODS,
  PaymentMethod,
  TravelIncome,
  formatCOP,
  formatCOPDigitsLive,
  formatIsoDateSpanish,
  getTodayIsoDate,
} from '../data/travelBudget';

interface IncomeFormScreenProps {
  currentAvailableBalance: number;
  onCancel: () => void;
  onSaveIncome: (income: TravelIncome) => void;
}

const DESCRIPTION_SUGGESTIONS = [
  'Salario',
  'Freelance',
  'Venta de computador',
  'Bonificación',
  'Reembolso',
];

const AMOUNT_SHORTCUTS = [250000, 500000, 850000, 1500000];

export function IncomeFormScreen({
  currentAvailableBalance,
  onCancel,
  onSaveIncome,
}: IncomeFormScreenProps) {
  const [rawDigits, setRawDigits] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<IncomeCategory>('Salario');
  const [isoDate, setIsoDate] = useState<string>(getTodayIsoDate);
  const [paymentMethod, setPaymentMethod] =
    useState<PaymentMethod>('Cuenta bancaria');
  const [notes, setNotes] = useState('');

  const [errors, setErrors] = useState<{
    amount?: string;
    description?: string;
    category?: string;
    isoDate?: string;
    paymentMethod?: string;
  }>({});

  const [savePhase, setSavePhase] = useState<'idle' | 'saving' | 'success'>(
    'idle'
  );

  const parsedAmount = rawDigits ? Number(rawDigits) : 0;
  const formattedLiveValue = formatCOPDigitsLive(rawDigits);
  const projectedBalance = currentAvailableBalance + parsedAmount;

  const handleAmountChange = (inputValue: string) => {
    if (inputValue.includes('-')) {
      setErrors((prev) => ({
        ...prev,
        amount: 'No se permiten valores negativos. Ingresa un monto positivo.',
      }));
      return;
    }
    const digitsOnly = inputValue.replace(/[^\d]/g, '');
    setRawDigits(digitsOnly);
    if (errors.amount) {
      setErrors((prev) => ({ ...prev, amount: undefined }));
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (savePhase !== 'idle') return;

    const nextErrors: typeof errors = {};

    if (!rawDigits) {
      nextErrors.amount = 'El valor del ingreso es obligatorio.';
    } else if (parsedAmount <= 0 || Number.isNaN(parsedAmount)) {
      nextErrors.amount = 'El valor del ingreso debe ser mayor a $0 COP.';
    }

    if (!description.trim()) {
      nextErrors.description = 'Ingresa una descripción para identificar el ingreso.';
    }

    if (!category) {
      nextErrors.category = 'Selecciona una categoría.';
    }

    if (!isoDate) {
      nextErrors.isoDate = 'Selecciona la fecha del ingreso.';
    }

    if (!paymentMethod) {
      nextErrors.paymentMethod = 'Selecciona un medio de pago.';
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    const { day, dateLabel, fullDate } = formatIsoDateSpanish(isoDate);
    const newIncome: TravelIncome = {
      id: `ing-${Date.now().toString().slice(-5)}`,
      type: 'income',
      day,
      dateLabel,
      fullDate,
      isoDate,
      category,
      description: description.trim(),
      paymentMethod,
      notes: notes.trim() ? notes.trim() : undefined,
      amount: parsedAmount,
    };

    setSavePhase('saving');
    window.setTimeout(() => {
      setSavePhase('success');
      window.setTimeout(() => {
        onSaveIncome(newIncome);
      }, 750);
    }, 320);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
      className="mx-auto w-full max-w-3xl px-4 py-6 sm:px-6 sm:py-10"
    >
      {/* Top Back Navigation */}
      <div className="mb-6 flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={onCancel}
          disabled={savePhase !== 'idle'}
          className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-white/10 bg-[#131A2B] px-3.5 py-2 text-xs font-semibold text-slate-200 transition-all hover:border-white/20 hover:bg-[#1A233A] disabled:opacity-50"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Volver al Dashboard</span>
        </button>

        <span className="text-xs font-medium text-slate-400">
          Actualiza tu presupuesto disponible en COP
        </span>
      </div>

      {/* Main Dark Card */}
      <div className="rounded-2xl border border-white/10 bg-[#131A2B] p-6 shadow-[0_18px_50px_rgba(0,0,0,0.35)] sm:p-8">
        <div className="border-b border-white/10 pb-5">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#5B3DF5]/20 text-[#9B87FF] ring-1 ring-[#5B3DF5]/40">
              <Wallet className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h1 className="font-display text-xl font-bold tracking-tight text-white sm:text-2xl">
                Registrar Nuevo Ingreso
              </h1>
              <p className="mt-0.5 text-xs text-slate-400 sm:text-sm">
                Registra un ingreso del mes para incrementar automáticamente tu saldo disponible.
              </p>
            </div>
          </div>
        </div>

        {/* Success Animated Banner */}
        {savePhase === 'success' ? (
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.2 }}
            className="my-10 flex flex-col items-center justify-center rounded-2xl border border-emerald-500/30 bg-emerald-500/10 px-6 py-12 text-center"
          >
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-400 ring-1 ring-emerald-400/40">
              <CheckCircle2 className="h-7 w-7" aria-hidden="true" />
            </div>
            <p className="mt-4 font-display text-lg font-bold text-white">
              ✅ Ingreso registrado correctamente.
            </p>
            <p className="mt-1.5 font-mono text-sm font-semibold text-emerald-400 tabular-nums">
              +{formatCOP(parsedAmount)} · Nuevo saldo: {formatCOP(projectedBalance)}
            </p>
            <p className="mt-2 text-xs text-slate-400">
              Regresando automáticamente al Dashboard...
            </p>
          </motion.div>
        ) : (
          <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-6">
            {/* 1. Valor del ingreso (obligatorio) */}
            <div>
              <div className="flex items-baseline justify-between gap-2">
                <label
                  htmlFor="income-amount"
                  className="text-sm font-semibold text-slate-100"
                >
                  💰 Valor del ingreso <span className="text-[#8E78FF]">*</span>
                </label>
                {parsedAmount > 0 && (
                  <span className="font-mono text-xs font-semibold text-emerald-400 tabular-nums">
                    +{formatCOP(parsedAmount)}
                  </span>
                )}
              </div>

              <div className="relative mt-2">
                <input
                  id="income-amount"
                  type="text"
                  inputMode="numeric"
                  autoFocus
                  value={formattedLiveValue}
                  onChange={(e) => handleAmountChange(e.target.value)}
                  placeholder="$850.000"
                  className={`h-13 w-full rounded-xl border bg-[#0D1322] pl-4 pr-16 font-mono text-xl font-bold text-white placeholder:font-normal placeholder:text-slate-500 focus:outline-none focus:ring-2 ${
                    errors.amount
                      ? 'border-rose-500/70 focus:border-rose-500 focus:ring-rose-500/25'
                      : 'border-white/10 focus:border-[#5B3DF5] focus:ring-[#5B3DF5]/30'
                  }`}
                />
                <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-xs font-semibold text-slate-400">
                  COP
                </span>
              </div>

              {/* Quick shortcuts */}
              <div className="mt-2.5 flex flex-wrap gap-2">
                {AMOUNT_SHORTCUTS.map((amt) => (
                  <button
                    key={amt}
                    type="button"
                    onClick={() => {
                      setRawDigits(String(amt));
                      setErrors((prev) => ({ ...prev, amount: undefined }));
                    }}
                    className="rounded-lg border border-white/10 bg-[#192238] px-2.5 py-1 font-mono text-xs font-medium text-slate-300 transition-all hover:border-[#5B3DF5] hover:bg-[#5B3DF5]/20 hover:text-white"
                  >
                    {formatCOPDigitsLive(String(amt))}
                  </button>
                ))}
              </div>

              {errors.amount && (
                <p className="mt-1.5 text-xs font-medium text-rose-400">
                  {errors.amount}
                </p>
              )}
            </div>

            {/* 2. Descripción */}
            <div>
              <label
                htmlFor="income-description"
                className="flex items-center gap-1.5 text-sm font-semibold text-slate-100"
              >
                <FileText className="h-4 w-4 text-slate-400" aria-hidden="true" />
                <span>
                  📝 Descripción <span className="text-[#8E78FF]">*</span>
                </span>
              </label>
              <input
                id="income-description"
                type="text"
                maxLength={70}
                value={description}
                onChange={(e) => {
                  setDescription(e.target.value);
                  if (errors.description) {
                    setErrors((prev) => ({ ...prev, description: undefined }));
                  }
                }}
                placeholder="Ej. Salario, Freelance, Venta de computador, Bonificación, Reembolso"
                className={`mt-2 h-11 w-full rounded-xl border bg-[#0D1322] px-4 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 ${
                  errors.description
                    ? 'border-rose-500/70 focus:border-rose-500 focus:ring-rose-500/25'
                    : 'border-white/10 focus:border-[#5B3DF5] focus:ring-[#5B3DF5]/30'
                }`}
              />
              <div className="mt-2 flex flex-wrap gap-1.5">
                {DESCRIPTION_SUGGESTIONS.map((item) => (
                  <button
                    key={item}
                    type="button"
                    onClick={() => {
                      setDescription(item);
                      setErrors((prev) => ({ ...prev, description: undefined }));
                    }}
                    className="rounded-lg border border-white/10 bg-[#192238] px-2.5 py-1 text-xs text-slate-300 transition-colors hover:border-[#5B3DF5] hover:text-white"
                  >
                    {item}
                  </button>
                ))}
              </div>
              {errors.description && (
                <p className="mt-1.5 text-xs font-medium text-rose-400">
                  {errors.description}
                </p>
              )}
            </div>

            {/* 3, 4 & 5: Categoría, Fecha del ingreso, Medio de pago */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              {/* Categoría */}
              <div>
                <label
                  htmlFor="income-category"
                  className="flex items-center gap-1.5 text-sm font-semibold text-slate-100"
                >
                  <Tag className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                  <span>
                    📂 Categoría <span className="text-[#8E78FF]">*</span>
                  </span>
                </label>
                <select
                  id="income-category"
                  value={category}
                  onChange={(e) => {
                    setCategory(e.target.value as IncomeCategory);
                    if (errors.category) {
                      setErrors((prev) => ({ ...prev, category: undefined }));
                    }
                  }}
                  className="mt-2 h-11 w-full rounded-xl border border-white/10 bg-[#0D1322] px-3 text-sm text-white focus:border-[#5B3DF5] focus:outline-none focus:ring-2 focus:ring-[#5B3DF5]/30"
                >
                  {INCOME_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat} className="bg-[#131A2B]">
                      {cat}
                    </option>
                  ))}
                </select>
                {errors.category && (
                  <p className="mt-1 text-xs font-medium text-rose-400">
                    {errors.category}
                  </p>
                )}
              </div>

              {/* Fecha del ingreso */}
              <div>
                <label
                  htmlFor="income-date"
                  className="flex items-center gap-1.5 text-sm font-semibold text-slate-100"
                >
                  <Calendar
                    className="h-3.5 w-3.5 text-slate-400"
                    aria-hidden="true"
                  />
                  <span>
                    📅 Fecha del ingreso <span className="text-[#8E78FF]">*</span>
                  </span>
                </label>
                <input
                  id="income-date"
                  type="date"
                  value={isoDate}
                  onChange={(e) => {
                    setIsoDate(e.target.value);
                    if (errors.isoDate) {
                      setErrors((prev) => ({ ...prev, isoDate: undefined }));
                    }
                  }}
                  className={`mt-2 h-11 w-full rounded-xl border bg-[#0D1322] px-3 text-sm text-white focus:outline-none focus:ring-2 ${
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

              {/* Medio de pago */}
              <div>
                <label
                  htmlFor="income-payment-method"
                  className="flex items-center gap-1.5 text-sm font-semibold text-slate-100"
                >
                  <Landmark
                    className="h-3.5 w-3.5 text-slate-400"
                    aria-hidden="true"
                  />
                  <span>
                    🏦 Medio de pago <span className="text-[#8E78FF]">*</span>
                  </span>
                </label>
                <select
                  id="income-payment-method"
                  value={paymentMethod}
                  onChange={(e) => {
                    setPaymentMethod(e.target.value as PaymentMethod);
                    if (errors.paymentMethod) {
                      setErrors((prev) => ({
                        ...prev,
                        paymentMethod: undefined,
                      }));
                    }
                  }}
                  className="mt-2 h-11 w-full rounded-xl border border-white/10 bg-[#0D1322] px-3 text-sm text-white focus:border-[#5B3DF5] focus:outline-none focus:ring-2 focus:ring-[#5B3DF5]/30"
                >
                  {PAYMENT_METHODS.map((method) => (
                    <option key={method} value={method} className="bg-[#131A2B]">
                      {method}
                    </option>
                  ))}
                </select>
                {errors.paymentMethod && (
                  <p className="mt-1 text-xs font-medium text-rose-400">
                    {errors.paymentMethod}
                  </p>
                )}
              </div>
            </div>

            {/* 6. Observaciones (opcional) */}
            <div>
              <label
                htmlFor="income-notes"
                className="block text-sm font-semibold text-slate-100"
              >
                📝 Observaciones{' '}
                <span className="font-normal text-slate-400">(opcional)</span>
              </label>
              <textarea
                id="income-notes"
                rows={3}
                maxLength={240}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Notas adicionales sobre el origen o detalle de este ingreso..."
                className="mt-2 w-full rounded-xl border border-white/10 bg-[#0D1322] px-4 py-3 text-sm text-white placeholder:text-slate-500 focus:border-[#5B3DF5] focus:outline-none focus:ring-2 focus:ring-[#5B3DF5]/30"
              />
            </div>

            {/* Live Impact Summary */}
            <div className="rounded-xl border border-white/10 bg-[#0D1322]/90 p-4">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <span className="text-xs text-slate-400">
                  Saldo disponible actual:{' '}
                  <strong className="font-mono text-slate-200 tabular-nums">
                    {formatCOP(currentAvailableBalance)}
                  </strong>
                </span>
                <span className="text-xs text-slate-400">
                  Nuevo saldo disponible proyectado:{' '}
                  <strong className="font-mono text-emerald-400 tabular-nums">
                    {formatCOP(projectedBalance)}
                  </strong>
                </span>
              </div>
            </div>

            {/* Form Actions: Guardar ingreso (morado #5B3DF5) + Cancelar (gris) */}
            <div className="flex flex-col-reverse gap-3 border-t border-white/10 pt-5 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={onCancel}
                disabled={savePhase !== 'idle'}
                className="inline-flex min-h-[44px] items-center justify-center rounded-xl bg-slate-700/80 px-5 py-2.5 text-sm font-semibold text-slate-100 transition-all hover:bg-slate-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-400 disabled:opacity-50"
              >
                Cancelar
              </button>

              <button
                type="submit"
                disabled={savePhase !== 'idle'}
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#5B3DF5] px-6 py-2.5 text-sm font-semibold text-white shadow-[0_8px_24px_rgba(91,61,245,0.35)] transition-all hover:-translate-y-0.5 hover:bg-[#4E31E3] hover:shadow-[0_12px_28px_rgba(91,61,245,0.45)] active:translate-y-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5B3DF5] disabled:opacity-75"
              >
                {savePhase === 'saving' ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    <span>Guardando ingreso...</span>
                  </>
                ) : (
                  <span>Guardar ingreso</span>
                )}
              </button>
            </div>
          </form>
        )}
      </div>
    </motion.div>
  );
}
