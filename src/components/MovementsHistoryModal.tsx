import { useMemo, useState } from 'react';
import {
  ArrowDownUp,
  Check,
  ChevronRight,
  Pencil,
  Plus,
  Receipt,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import {
  CATEGORIES,
  ExpenseCategory,
  TRIP_MONTH_LABEL,
  TravelExpense,
  TravelMovement,
  formatCOP,
  formatMovementDateDisplay,
} from '../data/travelBudget';
import { CategoryIcon } from './CategoryIcon';

interface MovementsHistoryModalProps {
  movements: TravelMovement[];
  onClose: () => void;
  onSelectMovement: (movement: TravelMovement) => void;
  onOpenNewExpense: () => void;
  onEditExpense: (expense: TravelExpense) => void;
  onDeleteExpense: (expenseId: string) => void;
}

type TypeFilter = 'Todos' | 'Gastos' | 'Ingresos' | ExpenseCategory;

export function MovementsHistoryModal({
  movements,
  onClose,
  onSelectMovement,
  onOpenNewExpense,
  onEditExpense,
  onDeleteExpense,
}: MovementsHistoryModalProps) {
  const [sortOrder, setSortOrder] = useState<'desc' | 'asc'>('desc');
  const [filter, setFilter] = useState<TypeFilter>('Todos');
  const [searchQuery, setSearchQuery] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const filteredMovements = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    const list = movements.filter((item) => {
      let matchesFilter = true;
      if (filter === 'Gastos') matchesFilter = item.type === 'expense';
      else if (filter === 'Ingresos') matchesFilter = item.type === 'income';
      else if (filter !== 'Todos') {
        matchesFilter = item.type === 'expense' && item.category === filter;
      }

      const matchesQuery =
        !query ||
        item.description.toLowerCase().includes(query) ||
        item.category.toLowerCase().includes(query) ||
        item.fullDate.toLowerCase().includes(query);
      return matchesFilter && matchesQuery;
    });

    const copy = [...list];
    if (sortOrder === 'desc') {
      return copy.reverse().sort((a, b) => b.isoDate.localeCompare(a.isoDate));
    }
    return copy.sort((a, b) => a.isoDate.localeCompare(b.isoDate));
  }, [filter, movements, searchQuery, sortOrder]);

  const netShown = useMemo(
    () =>
      filteredMovements.reduce(
        (sum, item) => sum + (item.type === 'income' ? item.amount : -item.amount),
        0
      ),
    [filteredMovements]
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="historial-movimientos-title"
    >
      <div className="flex max-h-[88vh] w-full max-w-2xl flex-col rounded-2xl border border-white/10 bg-[#131A2B] shadow-[0_24px_64px_rgba(0,0,0,0.5)]">
        <div className="flex items-start justify-between gap-4 border-b border-white/10 px-6 py-5">
          <div>
            <h2
              id="historial-movimientos-title"
              className="font-display text-lg font-bold tracking-tight text-white"
            >
              Movimientos del mes · {TRIP_MONTH_LABEL}
            </h2>
            <p className="mt-0.5 text-xs text-slate-400">
              Historial cronológico completo ({filteredMovements.length} movimientos) · Toca uno para ver el detalle
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar historial de movimientos"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-slate-400 transition-colors hover:bg-white/10 hover:text-white"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="space-y-3 border-b border-white/10 bg-[#0F1524] px-6 py-4">
          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar por categoría, descripción o fecha..."
                className="h-10 w-full rounded-xl border border-white/10 bg-[#131A2B] pl-9 pr-3 text-xs text-white placeholder:text-slate-500 focus:border-[#5B3DF5] focus:outline-none focus:ring-2 focus:ring-[#5B3DF5]/25"
              />
            </div>

            <button
              type="button"
              onClick={() =>
                setSortOrder((prev) => (prev === 'desc' ? 'asc' : 'desc'))
              }
              className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-xl border border-white/10 bg-[#131A2B] px-3.5 text-xs font-semibold text-slate-200 transition-colors hover:bg-white/5"
            >
              <ArrowDownUp className="h-3.5 w-3.5 text-[#9B87FF]" aria-hidden="true" />
              <span>
                {sortOrder === 'desc' ? 'Más recientes primero' : 'Cronológico'}
              </span>
            </button>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {(['Todos', 'Ingresos', 'Gastos', ...CATEGORIES] as TypeFilter[]).map(
              (option) => (
                <button
                  key={option}
                  type="button"
                  onClick={() => setFilter(option)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-medium transition-colors ${
                    filter === option
                      ? 'bg-[#5B3DF5] text-white'
                      : 'border border-white/10 bg-[#131A2B] text-slate-300 hover:bg-white/5'
                  }`}
                >
                  {option}
                </button>
              )
            )}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-3">
          {movements.length === 0 ? (
            <div className="my-6 flex flex-col items-center justify-center rounded-2xl border border-dashed border-white/10 bg-[#0D1322]/70 px-6 py-12 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-white/5 text-slate-400">
                <Receipt className="h-6 w-6" aria-hidden="true" />
              </div>
              <h3 className="mt-4 font-display text-base font-bold text-white">
                Tus gastos van a vivir aquí
              </h3>
              <p className="mt-1.5 max-w-xs text-xs leading-relaxed text-slate-400">
                Cada vez que pagues algo, lo registras y aparece en esta lista
              </p>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenNewExpense();
                }}
                className="mt-5 inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl bg-[#5B3DF5] px-5 py-2 text-xs font-semibold text-white shadow-[0_6px_20px_rgba(91,61,245,0.35)] transition-all hover:-translate-y-0.5 hover:bg-[#4B2EE0]"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>Registrar gasto</span>
              </button>
            </div>
          ) : filteredMovements.length > 0 ? (
            <ul className="divide-y divide-white/10">
              {filteredMovements.map((movement) => {
                const isIncome = movement.type === 'income';
                const displayDate = formatMovementDateDisplay(movement);
                const isConfirming = confirmDeleteId === movement.id;

                return (
                  <li
                    key={movement.id}
                    className="group -mx-2 flex items-center justify-between gap-2 rounded-xl px-2 py-2.5 transition-colors hover:bg-white/5"
                  >
                    <button
                      type="button"
                      onClick={() => onSelectMovement(movement)}
                      className="flex min-w-0 flex-1 items-center justify-between gap-3 rounded-lg py-1 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5B3DF5]"
                    >
                      <div className="flex min-w-0 items-center gap-3.5">
                        <CategoryIcon
                          category={isIncome ? undefined : movement.category}
                          isIncome={isIncome}
                        />
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-x-2 text-xs">
                            <span className="font-semibold text-white group-hover:text-[#A796FF]">
                              {isIncome ? movement.description : movement.category}
                            </span>
                            <span className="text-slate-600" aria-hidden="true">
                              ·
                            </span>
                            <span
                              className={`font-medium tabular-nums ${
                                isIncome ? 'text-emerald-400' : 'text-slate-400'
                              }`}
                            >
                              {isIncome ? `${displayDate} • Ingreso` : displayDate}
                            </span>
                          </div>
                          <p className="mt-0.5 truncate text-sm text-slate-400">
                            {isIncome
                              ? `${movement.category} · ${movement.paymentMethod}`
                              : movement.description}
                          </p>
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-2">
                        <span
                          className={`font-mono text-sm font-semibold tabular-nums ${
                            isIncome ? 'text-emerald-400' : 'text-slate-100'
                          }`}
                        >
                          {isIncome
                            ? `+${formatCOP(movement.amount)}`
                            : formatCOP(movement.amount)}
                        </span>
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
                              className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-[#5B3DF5]/25 hover:text-[#C4B5FD]"
                            >
                              <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(movement.id)}
                              aria-label={`Eliminar gasto ${movement.description}`}
                              title="Eliminar gasto"
                              className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-rose-500/20 hover:text-rose-300"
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
          ) : (
            <div className="py-12 text-center">
              <p className="text-sm font-medium text-slate-300">
                No se encontraron movimientos con esos filtros.
              </p>
              <button
                type="button"
                onClick={() => {
                  setFilter('Todos');
                  setSearchQuery('');
                }}
                className="mt-3 rounded-lg bg-[#5B3DF5]/20 px-3 py-1.5 text-xs font-semibold text-[#A796FF]"
              >
                Limpiar filtros
              </button>
            </div>
          )}
        </div>

        <div className="flex items-center justify-between border-t border-white/10 px-6 py-4 text-xs">
          <span className="text-slate-400 tabular-nums">
            Balance neto mostrado ({filteredMovements.length} movimientos)
          </span>
          <span
            className={`font-mono text-sm font-bold tabular-nums ${
              netShown >= 0 ? 'text-emerald-400' : 'text-white'
            }`}
          >
            {netShown > 0 ? `+${formatCOP(netShown)}` : formatCOP(netShown)}
          </span>
        </div>
      </div>
    </div>
  );
}
