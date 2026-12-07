import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Calendar,
  Hash,
  Landmark,
  Layers,
  Pencil,
  Trash2,
  X,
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

interface ExpenseDetailModalProps {
  movement: TravelMovement;
  effectiveBudget: number;
  onBack: () => void;
  onCloseAll: () => void;
  onEditExpense: (expense: TravelExpense) => void;
  onDeleteExpense: (expenseId: string) => void;
}

export function ExpenseDetailModal({
  movement,
  effectiveBudget,
  onBack,
  onCloseAll,
  onEditExpense,
  onDeleteExpense,
}: ExpenseDetailModalProps) {
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const isIncome = movement.type === 'income';
  const budgetShare =
    effectiveBudget > 0 ? (movement.amount / effectiveBudget) * 100 : 0;

  useEffect(() => {
    setConfirmingDelete(false);
  }, [movement.id]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="detalle-gasto-title"
    >
      <div className="w-full max-w-md rounded-2xl border border-white/10 bg-[#131A2B] shadow-[0_24px_64px_rgba(0,0,0,0.5)]">
        <div className="flex items-center justify-between border-b border-white/10 px-6 py-4">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-semibold text-slate-200 transition-colors hover:bg-white/10"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Volver</span>
          </button>

          <h2
            id="detalle-gasto-title"
            className="font-display text-sm font-semibold text-white"
          >
            {isIncome ? 'Detalle del ingreso' : 'Detalle del gasto'}
          </h2>

          <button
            type="button"
            onClick={onCloseAll}
            aria-label="Cerrar detalle"
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl text-slate-400 transition-colors hover:bg-white/10 hover:text-white"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="border-b border-white/10 bg-[#0F1524] px-6 py-6 text-center">
          <div className="mx-auto flex justify-center">
            <CategoryIcon
              category={isIncome ? undefined : movement.category}
              isIncome={isIncome}
            />
          </div>
          <p
            className={`mt-3 text-xs font-semibold ${
              isIncome ? 'text-emerald-400' : 'text-[#9B87FF]'
            }`}
          >
            {isIncome ? `Ingreso · ${movement.category}` : movement.category}
          </p>
          <p
            className={`mt-1 font-display text-3xl font-bold tracking-tight tabular-nums ${
              isIncome ? 'text-emerald-400' : 'text-white'
            }`}
          >
            {isIncome
              ? `+${formatCOP(movement.amount)}`
              : formatCOP(movement.amount)}
          </p>
          <p className="mt-2 text-sm text-slate-300">{movement.description}</p>
        </div>

        <dl className="divide-y divide-white/10 px-6 py-2 text-sm">
          <div className="flex items-center justify-between gap-4 py-3.5">
            <dt className="flex items-center gap-2 text-slate-400">
              <Calendar className="h-4 w-4 text-slate-500" aria-hidden="true" />
              <span>Fecha del registro</span>
            </dt>
            <dd className="font-semibold text-white tabular-nums">
              {formatMovementDateDisplay(movement)} ({movement.fullDate})
            </dd>
          </div>

          {isIncome ? (
            <div className="flex items-center justify-between gap-4 py-3.5">
              <dt className="flex items-center gap-2 text-slate-400">
                <Landmark className="h-4 w-4 text-slate-500" aria-hidden="true" />
                <span>Medio de pago</span>
              </dt>
              <dd className="font-semibold text-white">
                {movement.paymentMethod}
              </dd>
            </div>
          ) : (
            <div className="flex items-center justify-between gap-4 py-3.5">
              <dt className="flex items-center gap-2 text-slate-400">
                <Layers className="h-4 w-4 text-slate-500" aria-hidden="true" />
                <span>Día del viaje</span>
              </dt>
              <dd className="font-semibold text-white tabular-nums">
                Día {movement.day} de {DAYS_IN_MONTH}
              </dd>
            </div>
          )}

          {isIncome && movement.notes && (
            <div className="py-3.5">
              <dt className="text-slate-400">Observaciones</dt>
              <dd className="mt-1 text-xs leading-relaxed text-slate-200">
                {movement.notes}
              </dd>
            </div>
          )}

          <div className="flex items-center justify-between gap-4 py-3.5">
            <dt className="flex items-center gap-2 text-slate-400">
              <Hash className="h-4 w-4 text-slate-500" aria-hidden="true" />
              <span>Referencia</span>
            </dt>
            <dd className="font-mono text-xs font-semibold text-slate-300">
              {movement.id.toUpperCase()}
            </dd>
          </div>

          <div className="flex items-center justify-between gap-4 py-3.5">
            <dt className="text-slate-400">
              {isIncome
                ? 'Aporte sobre presupuesto'
                : 'Peso en el presupuesto'}
            </dt>
            <dd className="font-mono font-semibold text-white tabular-nums">
              {formatPercentage(budgetShare)}
            </dd>
          </div>
        </dl>

        {confirmingDelete && !isIncome ? (
          <div className="border-t border-white/10 px-6 py-4">
            <div className="rounded-xl border border-rose-500/35 bg-rose-950/30 p-3.5">
              <p className="text-xs font-medium text-rose-200">
                ¿Seguro que deseas eliminar este gasto de {formatCOP(movement.amount)}?
              </p>
              <div className="mt-3 flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setConfirmingDelete(false)}
                  className="inline-flex min-h-[38px] flex-1 items-center justify-center rounded-xl border border-white/10 bg-[#1B243B] px-3 text-xs font-semibold text-slate-200 hover:bg-white/10"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteExpense(movement.id)}
                  className="inline-flex min-h-[38px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-rose-600 px-3 text-xs font-semibold text-white transition-colors hover:bg-rose-500"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Sí, eliminar</span>
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="flex items-center justify-between gap-2.5 border-t border-white/10 px-6 py-4">
            <button
              type="button"
              onClick={onBack}
              className="inline-flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-[#1B243B] px-4 py-2 text-sm font-semibold text-slate-200 transition-colors hover:bg-white/10"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span>Volver</span>
            </button>

            {!isIncome && (
              <>
                <button
                  type="button"
                  onClick={() => onEditExpense(movement)}
                  className="inline-flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-xl border border-[#5B3DF5]/45 bg-[#5B3DF5]/15 px-4 py-2 text-sm font-semibold text-[#C4B5FD] transition-colors hover:bg-[#5B3DF5] hover:text-white"
                >
                  <Pencil className="h-4 w-4" aria-hidden="true" />
                  <span>Editar</span>
                </button>

                <button
                  type="button"
                  onClick={() => setConfirmingDelete(true)}
                  aria-label="Eliminar gasto"
                  title="Eliminar gasto"
                  className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl border border-rose-500/35 bg-rose-500/10 px-3.5 py-2 text-sm font-semibold text-rose-300 transition-colors hover:bg-rose-600 hover:text-white"
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                  <span>Borrar</span>
                </button>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
