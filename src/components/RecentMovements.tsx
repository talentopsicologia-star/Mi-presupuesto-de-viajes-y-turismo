import { useState } from 'react';
import {
  ArrowRight,
  Check,
  ChevronRight,
  History,
  Pencil,
  Plus,
  Receipt,
  Trash2,
  X,
} from 'lucide-react';
import {
  TravelExpense,
  TravelMovement,
  formatCOP,
  formatMovementDateDisplay,
  sortMovementsNewestFirst,
} from '../data/travelBudget';
import { CategoryIcon } from './CategoryIcon';

interface RecentMovementsProps {
  movements: TravelMovement[];
  hasExpenses: boolean;
  selectedMovementId: string | null;
  onOpenAllHistory: () => void;
  onSelectMovement: (movement: TravelMovement) => void;
  onOpenNewExpense: () => void;
  onEditExpense: (expense: TravelExpense) => void;
  onDeleteExpense: (expenseId: string) => void;
}

export function RecentMovements({
  movements,
  hasExpenses,
  selectedMovementId,
  onOpenAllHistory,
  onSelectMovement,
  onOpenNewExpense,
  onEditExpense,
  onDeleteExpense,
}: RecentMovementsProps) {
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const latestFive = sortMovementsNewestFirst(movements).slice(0, 5);

  const netLatest = latestFive.reduce(
    (sum, item) => sum + (item.type === 'income' ? item.amount : -item.amount),
    0
  );

  return (
    <section
      aria-labelledby="ultimos-movimientos-heading"
      className="flex flex-col justify-between rounded-2xl border border-white/10 bg-[#131A2B] p-5 shadow-[0_10px_30px_rgba(0,0,0,0.22)] sm:p-6"
    >
      <div>
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <h2
                id="ultimos-movimientos-heading"
                className="font-display text-base font-semibold tracking-tight text-white"
              >
                Movimientos recientes
              </h2>
              <History className="h-4 w-4 text-slate-400" aria-hidden="true" />
            </div>
            <p className="mt-0.5 text-xs text-slate-400">
              {hasExpenses
                ? 'Toca un movimiento para ver, editar o borrar'
                : 'Historial de gastos e ingresos del mes'}
            </p>
          </div>

          <button
            type="button"
            onClick={onOpenAllHistory}
            className="inline-flex min-h-[34px] shrink-0 items-center gap-1 whitespace-nowrap rounded-xl border border-white/10 bg-[#1B243B] px-3 py-1.5 text-xs font-semibold text-[#A796FF] transition-all hover:border-[#5B3DF5] hover:bg-[#5B3DF5]/20 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5B3DF5]"
          >
            <span>Ver todo</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>

        {!hasExpenses && movements.length === 0 ? (
          <div className="mt-6 flex flex-col items-center justify-center rounded-xl border border-dashed border-white/10 bg-[#0D1322]/70 px-5 py-8 text-center">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/5 text-slate-400">
              <Receipt className="h-5 w-5" aria-hidden="true" />
            </div>
            <h3 className="mt-4 font-display text-base font-bold text-white">
              Tus gastos van a vivir aquí
            </h3>
            <p className="mt-1.5 max-w-xs text-xs leading-relaxed text-slate-400">
              Cada vez que pagues algo, lo registras y aparece en esta lista
            </p>
            <button
              type="button"
              onClick={onOpenNewExpense}
              className="mt-5 inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl bg-[#5B3DF5] px-5 py-2 text-xs font-semibold text-white shadow-[0_6px_20px_rgba(91,61,245,0.35)] transition-all hover:-translate-y-0.5 hover:bg-[#4B2EE0] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5B3DF5]"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Registrar gasto</span>
            </button>
          </div>
        ) : (
          <ul className="mt-4 divide-y divide-white/10">
            {latestFive.map((movement) => {
              const isIncome = movement.type === 'income';
              const displayDate = formatMovementDateDisplay(movement);
              const isSelected = selectedMovementId === movement.id;
              const isConfirming = confirmDeleteId === movement.id;

              return (
                <li
                  key={movement.id}
                  className={`group -mx-2 flex items-center justify-between gap-2 rounded-xl px-2 py-2.5 transition-colors ${
                    isSelected ? 'bg-[#5B3DF5]/15' : 'hover:bg-white/5'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => onSelectMovement(movement)}
                    className="flex min-w-0 flex-1 items-center justify-between gap-3 rounded-lg py-0.5 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5B3DF5]"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <CategoryIcon
                        category={isIncome ? undefined : movement.category}
                        isIncome={isIncome}
                      />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-white group-hover:text-[#A796FF]">
                          {isIncome ? movement.description : movement.category}
                        </p>
                        <p className="mt-0.5 truncate text-xs text-slate-400">
                          {isIncome
                            ? `${displayDate} • Ingreso`
                            : movement.description}
                        </p>
                        {!isIncome && (
                          <p className="mt-0.5 text-[11px] font-medium text-slate-500 tabular-nums">
                            {displayDate}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-1.5 text-right">
                      <p
                        className={`font-mono text-sm font-semibold tabular-nums ${
                          isIncome ? 'text-emerald-400' : 'text-slate-100'
                        }`}
                      >
                        {isIncome
                          ? `+${formatCOP(movement.amount)}`
                          : formatCOP(movement.amount)}
                      </p>
                      <ChevronRight
                        className="h-4 w-4 text-slate-500 transition-transform group-hover:translate-x-0.5 group-hover:text-[#A796FF]"
                        aria-hidden="true"
                      />
                    </div>
                  </button>

                  {!isIncome && (
                    <div className="flex shrink-0 items-center gap-1 pl-1">
                      {isConfirming ? (
                        <div className="flex items-center gap-1 rounded-lg border border-rose-500/40 bg-rose-950/60 p-0.5">
                          <button
                            type="button"
                            onClick={() => {
                              setConfirmDeleteId(null);
                              onDeleteExpense(movement.id);
                            }}
                            aria-label={`Confirmar eliminar ${movement.description}`}
                            title="Confirmar eliminación"
                            className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-rose-600 text-white hover:bg-rose-500"
                          >
                            <Check className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            aria-label="Cancelar eliminación"
                            title="Cancelar"
                            className="inline-flex h-7 w-7 items-center justify-center rounded-md text-slate-300 hover:bg-white/10"
                          >
                            <X className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => onEditExpense(movement)}
                            aria-label={`Editar gasto ${movement.description}`}
                            title="Editar gasto"
                            className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-[#5B3DF5]/25 hover:text-[#C4B5FD]"
                          >
                            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(movement.id)}
                            aria-label={`Eliminar gasto ${movement.description}`}
                            title="Eliminar gasto"
                            className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-rose-500/20 hover:text-rose-300"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </>
                      )}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {movements.length > 0 && (
        <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-3.5 text-xs text-slate-400">
          <span>Balance neto (5 recientes · {movements.length} total)</span>
          <span
            className={`font-mono font-semibold tabular-nums ${
              netLatest >= 0 ? 'text-emerald-400' : 'text-slate-200'
            }`}
          >
            {netLatest > 0 ? `+${formatCOP(netLatest)}` : formatCOP(netLatest)}
          </span>
        </div>
      )}
    </section>
  );
}
