import { FormEvent, useState } from 'react';
import { motion } from 'motion/react';
import { ArrowRight, LogOut, Wallet } from 'lucide-react';
import { formatCOP, formatCOPDigitsLive } from '../data/travelBudget';

interface MonthlyBudgetOnboardingModalProps {
  userName: string;
  userEmail: string | null;
  onConfirmBudget: (monthlyBudget: number) => Promise<void>;
  onSignOut: () => Promise<void>;
}

const PRESET_BUDGETS = [1500000, 2500000, 3500000, 5000000];

export function MonthlyBudgetOnboardingModal({
  userName,
  userEmail,
  onConfirmBudget,
  onSignOut,
}: MonthlyBudgetOnboardingModalProps) {
  const [amountRaw, setAmountRaw] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const parsedAmount = amountRaw ? Number(amountRaw) : 0;
  const formattedLive = formatCOPDigitsLive(amountRaw);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!amountRaw || Number.isNaN(parsedAmount) || parsedAmount <= 0) {
      setError('Ingresa tu presupuesto mensual mayor a $0 COP.');
      return;
    }

    if (parsedAmount > 500000000) {
      setError('El presupuesto supera el límite máximo permitido.');
      return;
    }

    setIsSaving(true);
    try {
      await onConfirmBudget(Math.round(parsedAmount));
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'No se pudo guardar tu presupuesto. Intenta de nuevo.'
      );
      setIsSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B0F1A]/90 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="onboarding-budget-title"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
        className="w-full max-w-md rounded-2xl border border-white/10 bg-[#131A2B] p-6 shadow-[0_24px_64px_rgba(0,0,0,0.55)] sm:p-7"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#5B3DF5]/20 text-[#9B87FF]">
            <Wallet className="h-5 w-5" aria-hidden="true" />
          </div>
          <button
            type="button"
            onClick={() => void onSignOut()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-[#0D1322] px-2.5 py-1.5 text-xs font-medium text-slate-300 transition-colors hover:bg-white/10 hover:text-white"
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Cambiar cuenta</span>
          </button>
        </div>

        <h2
          id="onboarding-budget-title"
          className="mt-4 font-display text-xl font-bold tracking-tight text-white"
        >
          ¡Hola, {userName}! ¿Cuál es tu presupuesto mensual?
        </h2>
        <p className="mt-1.5 text-sm leading-relaxed text-slate-400">
          Tu cuenta comienza desde cero. Define tu presupuesto base en pesos colombianos (COP) para calcular tu saldo disponible desde el primer registro.
        </p>

        {userEmail && (
          <p className="mt-2 text-xs text-slate-500">
            Cuenta conectada: <span className="text-slate-300">{userEmail}</span>
          </p>
        )}

        <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4">
          <div>
            <div className="flex items-baseline justify-between gap-2">
              <label
                htmlFor="onboarding-budget-input"
                className="text-xs font-semibold text-slate-200"
              >
                Presupuesto mensual (COP)
              </label>
              {parsedAmount > 0 && (
                <span className="font-mono text-xs font-semibold text-[#9B87FF] tabular-nums">
                  {formatCOP(parsedAmount)}
                </span>
              )}
            </div>

            <div className="relative mt-2">
              <input
                id="onboarding-budget-input"
                type="text"
                inputMode="numeric"
                autoFocus
                disabled={isSaving}
                value={formattedLive}
                onChange={(e) => {
                  setAmountRaw(e.target.value.replace(/[^\d]/g, ''));
                  if (error) setError(null);
                }}
                placeholder="$3.500.000"
                className={`h-12 w-full rounded-xl border bg-[#0D1322] pl-4 pr-16 font-mono text-lg font-bold text-white placeholder:font-normal placeholder:text-slate-500 focus:outline-none focus:ring-2 ${
                  error
                    ? 'border-rose-500/70 focus:border-rose-500 focus:ring-rose-500/25'
                    : 'border-white/10 focus:border-[#5B3DF5] focus:ring-[#5B3DF5]/30'
                }`}
              />
              <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-semibold text-slate-400">
                COP
              </span>
            </div>

            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {PRESET_BUDGETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  disabled={isSaving}
                  onClick={() => {
                    setAmountRaw(String(preset));
                    if (error) setError(null);
                  }}
                  className="rounded-lg border border-white/10 bg-[#1B243B] px-2.5 py-1 font-mono text-xs font-medium text-slate-300 transition-colors hover:border-[#5B3DF5] hover:bg-[#5B3DF5]/20 hover:text-white"
                >
                  {formatCOPDigitsLive(String(preset))}
                </button>
              ))}
            </div>

            {error && (
              <p className="mt-2 text-xs font-medium text-rose-400">{error}</p>
            )}
          </div>

          <button
            type="submit"
            disabled={isSaving}
            className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#5B3DF5] px-5 text-sm font-semibold text-white shadow-[0_8px_22px_rgba(91,61,245,0.38)] transition-all hover:bg-[#4B2EE0] disabled:cursor-not-allowed disabled:opacity-60"
          >
            <span>
              {isSaving
                ? 'Guardando presupuesto...'
                : 'Guardar presupuesto y empezar'}
            </span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </form>
      </motion.div>
    </div>
  );
}
