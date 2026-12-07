import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Calendar,
  Hash,
  Landmark,
  Layers,
  Pencil,
  Trash2,
} from 'lucide-react';
import {
  DAYS_IN_MONTH,
  TravelExpense,
  TravelMovement,
  formatCOP,
  formatMovementDateDisplay,
  formatPercentage,
} from '../data/travelBudget';
import { CategoryIcon } from './CategoryIcon';

interface ExpenseDetailCardProps {
  movement: TravelMovement | null;
  effectiveBudget: number;
  onClearSelection: () => void;
  onEditExpense: (expense: TravelExpense) => void;
  onDeleteExpense: (expenseId: string) => void;
}

export function ExpenseDetailCard({
  movement,
  effectiveBudget,
  onClearSelection,
  onEditExpense,
  onDeleteExpense,
}: ExpenseDetailCardProps) {
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  useEffect(() => {
    setConfirmingDelete(false);
  }, [movement?.id]);

  if (!movement) {
    return (
      <section
        aria-labelledby="detalle-inline-heading"
        className="rounded-2xl border border-white/10 bg-[#131A2B] p-5 shadow-[0_10px_30px_rgba(0,0,0,0.22)] sm:p-6"
      >
        <h2
          id="detalle-inline-heading"
          className="font-display text-base font-semibold tracking-tight text-white"
        >
          Detalle
        </h2>
        <div className="mt-4 rounded-xl border border-dashed border-white/10 bg-[#0D1322]/60 px-4 py-6 text-center">
          <p className="text-sm text-slate-400">
            Selecciona un gasto en Movimientos para ver el detalle
          </p>
        </div>
      </section>
    );
  }

  const isIncome = movement.type === 'income';
  const budgetShare =
    effectiveBudget > 0 ? (movement.amount / effectiveBudget) * 100 : 0;

  return (
    <section
      aria-labelledby="detalle-inline-heading"
      className="rounded-2xl border border-white/10 bg-[#131A2B] p-5 shadow-[0_10px_30px_rgba(0,0,0,0.22)] sm:p-6"
    >
      <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-3.5">
        <h2
          id="detalle-inline-heading"
          className="font-display text-base font-semibold tracking-tight text-white"
        >
          Detalle
        </h2>
        <span
          className={`text-xs font-semibold ${
            isIncome ? 'text-emerald-400' : 'text-[#9B87FF]'
          }`}
        >
          {isIncome ? `Ingreso · ${movement.category}` : movement.category}
        </span>
      </div>

      <div className="mt-4 flex items-center gap-3.5 rounded-xl bg-[#0D1322] p-3.5">
        <CategoryIcon
          category={isIncome ? undefined : movement.category}
          isIncome={isIncome}
        />
        <div className="min-w-0 flex-1">
          <p
            className={`font-display text-xl font-bold tracking-tight tabular-nums ${
              isIncome ? 'text-emerald-400' : 'text-white'
            }`}
          >
            {isIncome
              ? `+${formatCOP(movement.amount)}`
              : formatCOP(movement.amount)}
          </p>
          <p className="mt-0.5 truncate text-xs text-slate-300">
            {movement.description}
          </p>
        </div>
      </div>

      <dl className="mt-3 divide-y divide-white/10 text-xs">
        <div className="flex items-center justify-between gap-3 py-2.5">
          <dt className="flex items-center gap-1.5 text-slate-400">
            <Calendar className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
            <span>Fecha</span>
          </dt>
          <dd className="font-semibold text-white tabular-nums">
            {formatMovementDateDisplay(movement)} ({movement.fullDate})
          </dd>
        </div>

        {isIncome ? (
          <div className="flex items-center justify-between gap-3 py-2.5">
            <dt className="flex items-center gap-1.5 text-slate-400">
              <Landmark className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
              <span>Medio de pago</span>
            </dt>
            <dd className="font-semibold text-white">{movement.paymentMethod}</dd>
          </div>
        ) : (
          <div className="flex items-center justify-between gap-3 py-2.5">
            <dt className="flex items-center gap-1.5 text-slate-400">
              <Layers className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
              <span>Día del viaje</span>
            </dt>
            <dd className="font-semibold text-white tabular-nums">
              Día {movement.day} de {DAYS_IN_MONTH}
            </dd>
          </div>
        )}

        <div className="flex items-center justify-between gap-3 py-2.5">
          <dt className="flex items-center gap-1.5 text-slate-400">
            <Hash className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
            <span>Referencia</span>
          </dt>
          <dd className="font-mono font-semibold text-slate-300">
            {movement.id.toUpperCase()}
          </dd>
        </div>

        <div className="flex items-center justify-between gap-3 py-2.5">
          <dt className="text-slate-400">
            {isIncome ? 'Aporte al presupuesto' : 'Peso en el presupuesto'}
          </dt>
          <dd className="font-mono font-semibold text-white tabular-nums">
            {formatPercentage(budgetShare)}
          </dd>
        </div>
      </dl>

      {confirmingDelete && !isIncome ? (
        <div className="mt-4 rounded-xl border border-rose-500/35 bg-rose-950/30 p-3">
          <p className="text-xs font-medium text-rose-200">
            ¿Eliminar este gasto de {formatCOP(movement.amount)}?
          </p>
          <div className="mt-2.5 flex items-center gap-2">
            <button
              type="button"
              onClick={() => setConfirmingDelete(false)}
              className="inline-flex min-h-[34px] flex-1 items-center justify-center rounded-lg border border-white/10 bg-[#1B243B] px-3 text-xs font-semibold text-slate-200 hover:bg-white/10"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={() => onDeleteExpense(movement.id)}
              className="inline-flex min-h-[34px] flex-1 items-center justify-center gap-1.5 rounded-lg bg-rose-600 px-3 text-xs font-semibold text-white transition-colors hover:bg-rose-500"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Sí, eliminar</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="mt-4 flex items-center gap-2 border-t border-white/10 pt-4">
          <button
            type="button"
            onClick={onClearSelection}
            className="inline-flex min-h-[38px] flex-1 items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-[#1B243B] px-3 py-2 text-xs font-semibold text-slate-200 transition-colors hover:bg-white/10"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Volver</span>
          </button>

          {!isIncome && (
            <>
              <button
                type="button"
                onClick={() => onEditExpense(movement)}
                className="inline-flex min-h-[38px] flex-1 items-center justify-center gap-1.5 rounded-xl border border-[#5B3DF5]/45 bg-[#5B3DF5]/15 px-3 py-2 text-xs font-semibold text-[#C4B5FD] transition-colors hover:bg-[#5B3DF5] hover:text-white"
              >
                <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Editar</span>
              </button>
              <button
                type="button"
                onClick={() => setConfirmingDelete(true)}
                aria-label="Eliminar gasto"
                title="Eliminar gasto"
                className="inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl border border-rose-500/35 bg-rose-500/10 px-3 py-2 text-xs font-semibold text-rose-300 transition-colors hover:bg-rose-600 hover:text-white"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="sr-only sm:not-sr-only">Borrar</span>
              </button>
            </>
          )}
        </div>
      )}
    </section>
  );
}
