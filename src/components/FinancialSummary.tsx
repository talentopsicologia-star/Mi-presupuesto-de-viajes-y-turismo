import { FormEvent, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  Check,
  CheckCircle2,
  ChevronRight,
  Info,
  Pencil,
  PieChart,
  Plus,
  TrendingUp,
  X,
} from 'lucide-react';
import {
  CURRENT_TRIP_DAY,
  DAYS_IN_MONTH,
  TravelExpense,
  TravelIncome,
  formatCOP,
  formatPercentage,
} from '../data/travelBudget';

interface FinancialSummaryProps {
  baseBudget: number;
  onUpdateBudget: (newBudget: number) => void;
  expenses: TravelExpense[];
  incomes: TravelIncome[];
  onOpenNewIncome: () => void;
  onOpenNewExpense: () => void;
}

interface SparklineProps {
  values: number[];
  id: string;
  color?: string;
}

function MiniSparkline({ values, id, color = '#5B3DF5' }: SparklineProps) {
  const width = 92;
  const height = 38;
  const padY = 4;

  const safeValues = values.length > 0 ? values : [0, 0];
  const min = Math.min(...safeValues);
  const max = Math.max(...safeValues);
  const range = max - min || 1;

  const coords = safeValues.map((val, idx) => {
    const x = (idx / Math.max(1, safeValues.length - 1)) * width;
    const y =
      safeValues.length > 1 && max !== min
        ? padY + (1 - (val - min) / range) * (height - padY * 2)
        : height / 2;
    return { x, y };
  });

  const linePath = coords
    .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(' ');

  const areaPath = `${linePath} L ${width} ${height} L 0 ${height} Z`;

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="h-10 w-24 shrink-0 overflow-visible"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.35" />
          <stop offset="100%" stopColor={color} stopOpacity="0.0" />
        </linearGradient>
      </defs>
      <path d={areaPath} fill={`url(#${id})`} />
      <path
        d={linePath}
        fill="none"
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function FinancialSummary({
  baseBudget,
  onUpdateBudget,
  expenses,
  incomes,
  onOpenNewIncome,
  onOpenNewExpense,
}: FinancialSummaryProps) {
  const [isEditingBudget, setIsEditingBudget] = useState(false);
  const [budgetDraft, setBudgetDraft] = useState(String(baseBudget));
  const [budgetError, setBudgetError] = useState('');

  const totalIncomes = useMemo(
    () => incomes.reduce((sum, item) => sum + item.amount, 0),
    [incomes]
  );

  const effectiveBudget = baseBudget + totalIncomes;

  const totalSpent = useMemo(
    () => expenses.reduce((sum, item) => sum + item.amount, 0),
    [expenses]
  );

  const availableBalance = effectiveBudget - totalSpent;
  const isPositiveBalance = availableBalance >= 0;

  const spentPercent =
    effectiveBudget > 0
      ? (totalSpent / effectiveBudget) * 100
      : totalSpent > 0
        ? 100
        : 0;
  const clampedSpentBar = Math.min(100, Math.max(0, spentPercent));
  const availablePercent = Math.max(0, 100 - spentPercent);

  const activeDaysCount = useMemo(() => {
    const uniqueDays = new Set(expenses.map((e) => e.day));
    return Math.max(1, uniqueDays.size);
  }, [expenses]);

  const dailyAverage = totalSpent / activeDaysCount;
  const remainingDays = Math.max(1, DAYS_IN_MONTH - CURRENT_TRIP_DAY);
  const dailyAvailableRemaining = availableBalance / remainingDays;

  const { dailySeries, cumulativeSpentSeries, remainingSeries } = useMemo(() => {
    const byDay = new Map<number, number>();
    for (const item of expenses) {
      byDay.set(item.day, (byDay.get(item.day) ?? 0) + item.amount);
    }

    const sortedDays = [...byDay.keys()].sort((a, b) => a - b);
    const daily: number[] = [];
    const cumSpent: number[] = [];
    const rem: number[] = [];
    let running = 0;

    for (const d of sortedDays) {
      const amt = byDay.get(d) ?? 0;
      running += amt;
      daily.push(amt);
      cumSpent.push(running);
      rem.push(effectiveBudget - running);
    }

    return {
      dailySeries: daily,
      cumulativeSpentSeries: cumSpent,
      remainingSeries: rem,
    };
  }, [effectiveBudget, expenses]);

  const startEditing = () => {
    setBudgetDraft(String(baseBudget));
    setBudgetError('');
    setIsEditingBudget(true);
  };

  const cancelEditing = () => {
    setBudgetDraft(String(baseBudget));
    setBudgetError('');
    setIsEditingBudget(false);
  };

  const handleSaveBudget = (e: FormEvent) => {
    e.preventDefault();
    const cleaned = budgetDraft.replace(/[^\d]/g, '');
    const parsed = Number(cleaned);
    if (!cleaned || Number.isNaN(parsed) || parsed <= 0) {
      setBudgetError('Ingresa un monto mayor a $0 COP');
      return;
    }
    onUpdateBudget(parsed);
    setBudgetError('');
    setIsEditingBudget(false);
  };

  return (
    <div>
      {/* Row 1: 3-Column Dark KPI Strip */}
      <section
        aria-label="Resumen de métricas financieras"
        className="grid grid-cols-1 gap-4 md:grid-cols-3"
      >
        {/* KPI 1: Presupuesto disponible del mes (Base editable + Ingresos) */}
        <article className="flex flex-col justify-between rounded-2xl border border-white/10 bg-[#131A2B] p-5 shadow-[0_10px_30px_rgba(0,0,0,0.22)]">
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="flex items-center gap-1.5">
                <h2 className="font-display text-sm font-semibold text-white">
                  Presupuesto mensual
                </h2>
                <Info className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
              </div>
              <p className="mt-0.5 text-xs text-slate-400">
                {totalIncomes > 0
                  ? `Base ${formatCOP(baseBudget)} + ${formatCOP(totalIncomes)} ingresos`
                  : 'Editable directamente desde aquí'}
              </p>
            </div>

            {!isEditingBudget && (
              <button
                type="button"
                onClick={startEditing}
                className="inline-flex min-h-[32px] items-center gap-1 rounded-lg border border-white/10 bg-[#1B243B] px-2.5 py-1 text-xs font-medium text-slate-200 transition-colors hover:border-[#5B3DF5] hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5B3DF5]"
              >
                <Pencil className="h-3 w-3" aria-hidden="true" />
                <span>Editar</span>
              </button>
            )}
          </div>

          {isEditingBudget ? (
            <form onSubmit={handleSaveBudget} className="mt-3">
              <label htmlFor="budget-inline-input" className="sr-only">
                Nuevo presupuesto base mensual en pesos colombianos
              </label>
              <div className="flex items-center gap-1.5">
                <div className="relative flex-1">
                  <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 font-mono text-sm font-semibold text-slate-400">
                    $
                  </span>
                  <input
                    id="budget-inline-input"
                    type="text"
                    inputMode="numeric"
                    autoFocus
                    value={budgetDraft}
                    onChange={(e) => {
                      setBudgetDraft(e.target.value.replace(/[^\d]/g, ''));
                      if (budgetError) setBudgetError('');
                    }}
                    className="h-10 w-full rounded-xl border border-[#5B3DF5] bg-[#0D1322] pl-7 pr-3 font-mono text-sm font-semibold text-white focus:outline-none focus:ring-2 focus:ring-[#5B3DF5]/30"
                    placeholder="3500000"
                  />
                </div>
                <button
                  type="submit"
                  aria-label="Guardar presupuesto"
                  className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#5B3DF5] text-white transition-colors hover:bg-[#4B2EE0]"
                >
                  <Check className="h-4 w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={cancelEditing}
                  aria-label="Cancelar edición de presupuesto"
                  className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-[#1B243B] text-slate-300 transition-colors hover:bg-slate-700"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
              {budgetError ? (
                <p className="mt-1.5 text-xs font-medium text-rose-400">
                  {budgetError}
                </p>
              ) : (
                <p className="mt-1.5 text-[11px] text-slate-400 tabular-nums">
                  Base: {budgetDraft ? formatCOP(Number(budgetDraft)) : '$0 COP'}
                </p>
              )}
            </form>
          ) : (
            <div className="mt-4 flex items-end justify-between gap-2">
              <div className="min-w-0">
                <p className="font-display text-xl font-bold tracking-tight text-white tabular-nums xl:text-2xl">
                  {formatCOP(effectiveBudget)}
                </p>
                <span className="mt-1.5 inline-flex items-center gap-1 rounded-md bg-[#5B3DF5]/20 px-2 py-0.5 text-[11px] font-semibold text-[#A796FF] tabular-nums">
                  <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                  {totalIncomes > 0
                    ? `Incluye ${incomes.length} ingreso${incomes.length > 1 ? 's' : ''}`
                    : 'Tope del mes'}
                </span>
              </div>
              <MiniSparkline
                values={dailySeries}
                id="spark-budget"
                color="#7B61FF"
              />
            </div>
          )}
        </article>

        {/* KPI 2: Total gastado */}
        <article className="flex flex-col justify-between rounded-2xl border border-white/10 bg-[#131A2B] p-5 shadow-[0_10px_30px_rgba(0,0,0,0.22)]">
          <div>
            <div className="flex items-center gap-1.5">
              <h2 className="font-display text-sm font-semibold text-white">
                Total gastado
              </h2>
              <Info className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
            </div>
            <p className="mt-0.5 text-xs text-slate-400">
              {expenses.length} gastos registrados en el mes
            </p>
          </div>

          <div className="mt-4 flex items-end justify-between gap-2">
            <div className="min-w-0">
              <p className="font-display text-xl font-bold tracking-tight text-white tabular-nums xl:text-2xl">
                {formatCOP(totalSpent)}
              </p>
              <span
                className={`mt-1.5 inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-semibold tabular-nums ${
                  isPositiveBalance
                    ? 'bg-[#5B3DF5]/20 text-[#A796FF]'
                    : 'bg-rose-500/20 text-rose-300'
                }`}
              >
                <TrendingUp className="h-3 w-3" aria-hidden="true" />
                {formatPercentage(spentPercent)} gastado
              </span>
            </div>
            <MiniSparkline
              values={cumulativeSpentSeries}
              id="spark-spent"
              color={isPositiveBalance ? '#5B3DF5' : '#F43F5E'}
            />
          </div>
        </article>

        {/* KPI 3: Disponible para gastar + Estado de cuenta */}
        <article
          className={`flex flex-col justify-between rounded-2xl border p-5 shadow-[0_10px_30px_rgba(0,0,0,0.22)] ${
            isPositiveBalance
              ? 'border-white/10 bg-[#131A2B]'
              : 'border-rose-500/40 bg-rose-950/20'
          }`}
        >
          <div>
            <div className="flex items-center gap-1.5">
              <h2 className="font-display text-sm font-semibold text-white">
                Disponible para gastar
              </h2>
              <Info className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
            </div>
            <p className="mt-0.5 text-xs text-slate-400">
              Saldo disponible actualizado
            </p>
          </div>

          <div className="mt-4 flex items-end justify-between gap-2">
            <div className="min-w-0">
              <p
                className={`font-display text-xl font-bold tracking-tight tabular-nums xl:text-2xl ${
                  isPositiveBalance ? 'text-white' : 'text-rose-400'
                }`}
              >
                {formatCOP(availableBalance)}
              </p>
              <span
                className={`mt-1.5 inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-semibold tabular-nums ${
                  isPositiveBalance
                    ? 'bg-emerald-500/15 text-emerald-400'
                    : 'bg-rose-500/20 text-rose-300'
                }`}
              >
                {isPositiveBalance ? (
                  <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                ) : (
                  <AlertTriangle className="h-3 w-3" aria-hidden="true" />
                )}
                {isPositiveBalance ? 'Balance positivo' : 'Balance negativo'}
              </span>
            </div>
            <MiniSparkline
              values={remainingSeries}
              id="spark-available"
              color={isPositiveBalance ? '#10B981' : '#F43F5E'}
            />
          </div>
        </article>
      </section>

      {/* Acciones rápidas: Centered container 28px below top KPI cards */}
      <section
        aria-labelledby="acciones-rapidas-heading"
        className="mx-auto mt-7 mb-6 w-full max-w-2xl rounded-2xl border border-white/10 bg-[#131A2B] px-5 py-4 shadow-[0_10px_30px_rgba(0,0,0,0.22)] sm:px-6"
      >
        <h2
          id="acciones-rapidas-heading"
          className="text-center font-display text-xs font-semibold tracking-wide text-slate-400"
        >
          Acciones rápidas
        </h2>

        <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <button
            type="button"
            onClick={onOpenNewIncome}
            className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 whitespace-nowrap rounded-xl border border-emerald-500/35 bg-emerald-500/15 px-5 py-2.5 text-sm font-semibold text-emerald-300 shadow-[0_6px_18px_rgba(16,185,129,0.12)] transition-all hover:-translate-y-0.5 hover:bg-emerald-500/25 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400"
          >
            <TrendingUp className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Registrar ingreso</span>
          </button>

          <button
            type="button"
            onClick={onOpenNewExpense}
            className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-[#5B3DF5] px-5 py-2.5 text-sm font-semibold text-white shadow-[0_6px_20px_rgba(91,61,245,0.35)] transition-all hover:-translate-y-0.5 hover:bg-[#4B2EE0] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5B3DF5]"
          >
            <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Registrar gasto</span>
          </button>
        </div>
      </section>

      {/* Row 2: Progress Indicator (Left) + Account Status & Rule Card (Right) */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <section
          aria-labelledby="progreso-presupuesto-heading"
          className="rounded-2xl border border-white/10 bg-[#131A2B] p-5 shadow-[0_10px_30px_rgba(0,0,0,0.22)] lg:col-span-7"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <PieChart className="h-4 w-4 text-[#9B87FF]" aria-hidden="true" />
              <h2
                id="progreso-presupuesto-heading"
                className="font-display text-base font-semibold text-white"
              >
                Progreso del presupuesto
              </h2>
              <ChevronRight className="h-4 w-4 text-slate-500" aria-hidden="true" />
            </div>
            <span className="text-xs font-medium text-slate-400 tabular-nums">
              {formatPercentage(spentPercent)} consumido
            </span>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="flex items-start gap-3 rounded-xl border border-[#5B3DF5]/25 bg-[#5B3DF5]/10 p-4">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#5B3DF5] text-white">
                <TrendingUp className="h-4 w-4" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-medium text-slate-300">
                  Porcentaje gastado
                </p>
                <p className="mt-0.5 font-display text-lg font-bold text-white tabular-nums">
                  {formatPercentage(spentPercent)} · {formatCOP(totalSpent)}
                </p>
                <p className="mt-1 text-xs font-medium text-[#A796FF] tabular-nums">
                  Promedio: {formatCOP(dailyAverage)} / día
                </p>
              </div>
            </div>

            <div
              className={`flex items-start gap-3 rounded-xl border p-4 ${
                isPositiveBalance
                  ? 'border-emerald-500/25 bg-emerald-500/10'
                  : 'border-rose-500/30 bg-rose-500/10'
              }`}
            >
              <div
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-white ${
                  isPositiveBalance ? 'bg-emerald-500' : 'bg-rose-500'
                }`}
              >
                {isPositiveBalance ? (
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <AlertTriangle className="h-4 w-4" aria-hidden="true" />
                )}
              </div>
              <div className="min-w-0">
                <p className="text-xs font-medium text-slate-300">
                  {isPositiveBalance
                    ? 'Porcentaje disponible'
                    : 'Exceso sobre presupuesto'}
                </p>
                <p
                  className={`mt-0.5 font-display text-lg font-bold tabular-nums ${
                    isPositiveBalance ? 'text-white' : 'text-rose-300'
                  }`}
                >
                  {isPositiveBalance
                    ? `${formatPercentage(availablePercent)} · ${formatCOP(availableBalance)}`
                    : `${formatCOP(Math.abs(availableBalance))} excedido`}
                </p>
                <p
                  className={`mt-1 text-xs font-medium tabular-nums ${
                    isPositiveBalance ? 'text-emerald-400' : 'text-rose-300'
                  }`}
                >
                  {isPositiveBalance
                    ? `${formatCOP(dailyAvailableRemaining)} / día en ${remainingDays} días`
                    : 'Registra un ingreso o ajusta el presupuesto mensual'}
                </p>
              </div>
            </div>
          </div>

          <div className="mt-4">
            <div
              role="progressbar"
              aria-label="Porcentaje gastado frente a porcentaje disponible"
              aria-valuenow={Math.round(clampedSpentBar)}
              aria-valuemin={0}
              aria-valuemax={100}
              className={`flex h-2.5 w-full overflow-hidden rounded-full ${
                isPositiveBalance ? 'bg-emerald-500/25' : 'bg-rose-500/25'
              }`}
            >
              <div
                style={{ width: `${clampedSpentBar}%` }}
                className={`h-full transition-all duration-300 ${
                  isPositiveBalance ? 'bg-[#5B3DF5]' : 'bg-rose-500'
                }`}
              />
            </div>
            <div className="mt-2 flex items-center justify-between text-[11px] text-slate-400 tabular-nums">
              <span>Gastado: {formatPercentage(spentPercent)}</span>
              <span>
                {isPositiveBalance
                  ? `Disponible: ${formatPercentage(availablePercent)}`
                  : 'Límite superado'}
              </span>
            </div>
          </div>
        </section>

        {/* Estado de cuenta & Regla de cálculo */}
        <section
          aria-labelledby="estado-cuenta-heading"
          className={`flex flex-col justify-between rounded-2xl border p-5 shadow-[0_10px_30px_rgba(0,0,0,0.22)] lg:col-span-5 ${
            isPositiveBalance
              ? 'border-white/10 bg-[#131A2B]'
              : 'border-rose-500/40 bg-[#131A2B]'
          }`}
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2
                id="estado-cuenta-heading"
                className="font-display text-base font-semibold text-white"
              >
                Estado de cuenta
              </h2>
              <p className="mt-0.5 text-xs text-slate-400">
                Disponible = Presupuesto + Ingresos − Gastos
              </p>
            </div>

            <span
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold ${
                isPositiveBalance
                  ? 'bg-emerald-500/15 text-emerald-400'
                  : 'bg-rose-500/20 text-rose-300 ring-1 ring-rose-500/40'
              }`}
            >
              {isPositiveBalance ? (
                <ArrowDownRight className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              {isPositiveBalance ? 'Balance positivo' : 'Balance negativo'}
            </span>
          </div>

          <div
            className={`mt-4 rounded-xl border p-4 ${
              isPositiveBalance
                ? 'border-white/10 bg-[#0D1322]'
                : 'border-rose-500/30 bg-rose-950/20'
            }`}
          >
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 font-mono text-sm font-semibold text-white tabular-nums">
              <span>{formatCOP(baseBudget)}</span>
              {totalIncomes > 0 && (
                <>
                  <span className="text-slate-500">+</span>
                  <span className="text-emerald-400">
                    {formatCOP(totalIncomes)}
                  </span>
                </>
              )}
              <span className="text-slate-500">−</span>
              <span className="text-[#9B87FF]">{formatCOP(totalSpent)}</span>
              <span className="text-slate-500">=</span>
              <span
                className={
                  isPositiveBalance ? 'text-emerald-400' : 'text-rose-400'
                }
              >
                {formatCOP(availableBalance)}
              </span>
            </div>
            <p className="mt-2 text-xs text-slate-400">
              {isPositiveBalance
                ? 'Tu presupuesto mensual e ingresos cubren los gastos registrados.'
                : 'Tus gastos superan el presupuesto disponible actual.'}
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}
