import { useMemo, useState } from 'react';
import { BarChart3, Plus, TrendingUp, Wallet } from 'lucide-react';
import {
  CATEGORIES,
  CATEGORY_STYLES,
  CURRENT_TRIP_DAY,
  DailySpendPoint,
  ExpenseCategory,
  TravelExpense,
  buildMonthlyDailySeries,
  formatCOP,
  formatCOPCompact,
  formatPercentage,
} from '../data/travelBudget';

export type ChartMode = 'barras' | 'linea';

interface DailyExpensesChartProps {
  expenses: TravelExpense[];
  chartMode: ChartMode;
  onChartModeChange: (mode: ChartMode) => void;
  selectedCategory: ExpenseCategory | 'Todas';
  onSelectCategory: (category: ExpenseCategory | 'Todas') => void;
  onOpenNewExpense: () => void;
}

export function DailyExpensesChart({
  expenses,
  chartMode,
  onChartModeChange,
  selectedCategory,
  onSelectCategory,
  onOpenNewExpense,
}: DailyExpensesChartProps) {
  const [hoveredDay, setHoveredDay] = useState<number | null>(null);
  const [selectedDay, setSelectedDay] = useState<number>(CURRENT_TRIP_DAY);

  const series = useMemo(
    () => buildMonthlyDailySeries(expenses, selectedCategory),
    [expenses, selectedCategory]
  );

  const activePoints = useMemo(
    () => series.filter((point) => point.amount > 0),
    [series]
  );

  const totalFilteredSpent = useMemo(
    () => activePoints.reduce((acc, item) => acc + item.amount, 0),
    [activePoints]
  );

  const totalAllExpenses = useMemo(
    () => expenses.reduce((acc, item) => acc + item.amount, 0),
    [expenses]
  );

  const maxRecordedDay = useMemo(
    () => Math.max(CURRENT_TRIP_DAY, ...expenses.map((e) => e.day)),
    [expenses]
  );

  const averageDaily = useMemo(() => {
    if (selectedCategory === 'Todas') {
      return totalFilteredSpent / Math.max(1, maxRecordedDay);
    }
    return activePoints.length > 0 ? totalFilteredSpent / activePoints.length : 0;
  }, [activePoints.length, maxRecordedDay, selectedCategory, totalFilteredSpent]);

  const peakDay = useMemo(() => {
    return activePoints.reduce<DailySpendPoint | null>(
      (max, item) => (!max || item.amount > max.amount ? item : max),
      null
    );
  }, [activePoints]);

  const maxChartValue = useMemo(() => {
    const rawMax = peakDay ? peakDay.amount : 200000;
    const step = 50000;
    return Math.max(200000, Math.ceil((rawMax * 1.12) / step) * step);
  }, [peakDay]);

  const yTicks = useMemo(() => {
    return [
      0,
      Math.round(maxChartValue * 0.25),
      Math.round(maxChartValue * 0.5),
      Math.round(maxChartValue * 0.75),
      maxChartValue,
    ];
  }, [maxChartValue]);

  const activeDisplayDay = hoveredDay ?? selectedDay;
  const inspectedPoint =
    series.find((p) => p.day === activeDisplayDay) ?? series[CURRENT_TRIP_DAY - 1];

  const categoryTotals = useMemo(() => {
    return CATEGORIES.map((cat) => {
      const sum = expenses
        .filter((e) => e.category === cat)
        .reduce((acc, e) => acc + e.amount, 0);
      return {
        category: cat,
        total: sum,
        share: totalAllExpenses > 0 ? (sum / totalAllExpenses) * 100 : 0,
      };
    }).sort((a, b) => b.total - a.total);
  }, [expenses, totalAllExpenses]);

  const svgWidth = 720;
  const svgHeight = 258;
  const padLeft = 54;
  const padRight = 16;
  const padTop = 22;
  const padBottom = 46;
  const plotWidth = svgWidth - padLeft - padRight;
  const plotHeight = svgHeight - padTop - padBottom;

  const yForValue = (val: number) =>
    padTop +
    plotHeight -
    (Math.min(val, maxChartValue) / maxChartValue) * plotHeight;

  const slotWidth = plotWidth / series.length;
  const barWidth = Math.max(8, Math.min(15, slotWidth * 0.6));

  const recordedPointsForLine = series.filter((p) => p.day <= maxRecordedDay);
  const lineCoordinates = recordedPointsForLine.map((p) => ({
    x: padLeft + (p.day - 0.5) * slotWidth,
    y: yForValue(p.amount),
    point: p,
  }));

  const linePath = lineCoordinates
    .map(
      (coord, idx) =>
        `${idx === 0 ? 'M' : 'L'} ${coord.x.toFixed(1)} ${coord.y.toFixed(1)}`
    )
    .join(' ');

  const areaPath =
    lineCoordinates.length > 0
      ? `${linePath} L ${lineCoordinates[lineCoordinates.length - 1].x.toFixed(1)} ${(
          padTop + plotHeight
        ).toFixed(1)} L ${lineCoordinates[0].x.toFixed(1)} ${(
          padTop + plotHeight
        ).toFixed(1)} Z`
      : '';

  const avgY = yForValue(averageDaily);
  const primaryPurple = '#5B3DF5';
  const activeAccentColor =
    selectedCategory === 'Todas'
      ? primaryPurple
      : CATEGORY_STYLES[selectedCategory].color;

  const hoveredPoint =
    hoveredDay !== null ? series.find((p) => p.day === hoveredDay) ?? null : null;

  const hoveredTooltipPosition = useMemo(() => {
    if (!hoveredPoint) return null;
    const cx = padLeft + (hoveredPoint.day - 0.5) * slotWidth;
    const cy = yForValue(hoveredPoint.amount);
    const xPct = Math.min(86, Math.max(14, (cx / svgWidth) * 100));
    const yPct = Math.max(8, ((cy - 10) / svgHeight) * 100);
    return { xPct, yPct };
  }, [hoveredPoint, slotWidth, svgHeight, svgWidth, yForValue]);

  if (expenses.length === 0) {
    return (
      <section
        aria-labelledby="grafico-gastos-vacio-heading"
        className="flex h-full min-h-[380px] flex-col items-center justify-center rounded-2xl border border-white/10 bg-[#131A2B] p-8 text-center shadow-[0_10px_30px_rgba(0,0,0,0.22)]"
      >
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#5B3DF5]/15 text-[#9B87FF] ring-1 ring-[#5B3DF5]/30">
          <Wallet className="h-7 w-7" aria-hidden="true" />
        </div>
        <h2
          id="grafico-gastos-vacio-heading"
          className="mt-5 font-display text-xl font-bold tracking-tight text-white"
        >
          Aún no hay gastos este mes
        </h2>
        <p className="mt-2 max-w-sm text-sm text-slate-400">
          Registra el primero y empieza a ver en qué se va la plata
        </p>
        <button
          type="button"
          onClick={onOpenNewExpense}
          className="mt-6 inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl bg-[#5B3DF5] px-6 py-2.5 text-sm font-semibold text-white shadow-[0_8px_24px_rgba(91,61,245,0.35)] transition-all hover:-translate-y-0.5 hover:bg-[#4B2EE0] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5B3DF5]"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Registrar tu primer gasto</span>
        </button>
      </section>
    );
  }

  return (
    <section
      aria-labelledby="grafico-gastos-heading"
      className="flex h-full flex-col justify-between rounded-2xl border border-white/10 bg-[#131A2B] p-5 shadow-[0_10px_30px_rgba(0,0,0,0.22)] sm:p-6"
    >
      <div>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2
              id="grafico-gastos-heading"
              className="font-display text-base font-semibold tracking-tight text-white"
            >
              Actividad diaria del mes
            </h2>
            <p className="mt-0.5 text-xs text-slate-400">
              Pasa el mouse sobre cada barra o punto para ver fecha y monto exacto
            </p>
          </div>

          <div
            role="group"
            aria-label="Modo del gráfico"
            className="inline-flex shrink-0 self-start rounded-xl border border-white/10 bg-[#0D1322] p-1"
          >
            <button
              type="button"
              onClick={() => onChartModeChange('barras')}
              className={`inline-flex min-h-[34px] items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-1 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5B3DF5] ${
                chartMode === 'barras'
                  ? 'bg-[#5B3DF5] text-white shadow-xs'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <BarChart3 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Barras</span>
            </button>
            <button
              type="button"
              onClick={() => onChartModeChange('linea')}
              className={`inline-flex min-h-[34px] items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-1 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5B3DF5] ${
                chartMode === 'linea'
                  ? 'bg-[#5B3DF5] text-white shadow-xs'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <TrendingUp className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Línea</span>
            </button>
          </div>
        </div>

        {/* Selected/Hovered Day Readout */}
        <div className="mt-4 flex flex-col gap-2 border-y border-white/10 py-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs sm:text-sm">
              <span className="font-semibold text-white tabular-nums">
                {inspectedPoint.dateLabel}
              </span>
              <span className="text-slate-600" aria-hidden="true">
                ·
              </span>
              <span className="font-semibold text-[#9B87FF] tabular-nums">
                {formatCOP(inspectedPoint.amount)}
              </span>
              {inspectedPoint.expenses.length > 0 ? (
                <>
                  <span className="text-slate-600" aria-hidden="true">
                    ·
                  </span>
                  <span className="truncate text-slate-300">
                    {inspectedPoint.expenses.length === 1
                      ? `${inspectedPoint.expenses[0].category} — ${inspectedPoint.expenses[0].description}`
                      : `${inspectedPoint.expenses.length} gastos registrados este día`}
                  </span>
                </>
              ) : (
                <>
                  <span className="text-slate-600" aria-hidden="true">
                    ·
                  </span>
                  <span className="text-slate-500">
                    {inspectedPoint.day > maxRecordedDay
                      ? 'Día por transcurrir'
                      : 'Sin gastos registrados'}
                  </span>
                </>
              )}
            </div>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-400 tabular-nums">
            <span>
              Promedio:{' '}
              <strong className="font-semibold text-slate-200">
                {formatCOP(averageDaily)}
              </strong>
            </span>
            {peakDay && (
              <span>
                Máximo ({peakDay.dateLabel}):{' '}
                <strong className="font-semibold text-slate-200">
                  {formatCOP(peakDay.amount)}
                </strong>
              </span>
            )}
          </div>
        </div>

        {/* SVG Chart */}
        <div className="relative mt-3 w-full overflow-x-auto">
          <div className="relative min-w-[520px]">
            {hoveredPoint && hoveredTooltipPosition && (
              <div
                role="status"
                style={{
                  left: `${hoveredTooltipPosition.xPct}%`,
                  top: `${hoveredTooltipPosition.yPct}%`,
                }}
                className="pointer-events-none absolute z-20 -translate-x-1/2 -translate-y-full rounded-xl border border-white/15 bg-[#090D18] px-3 py-2 text-white shadow-xl"
              >
                <p className="text-[11px] font-medium text-slate-300 tabular-nums">
                  {hoveredPoint.dateLabel}
                </p>
                <p className="font-mono text-xs font-semibold text-white tabular-nums">
                  {formatCOP(hoveredPoint.amount)}
                </p>
                {hoveredPoint.expenses.length > 0 && (
                  <p className="mt-0.5 max-w-[180px] truncate text-[10px] text-[#A796FF]">
                    {hoveredPoint.expenses.length === 1
                      ? hoveredPoint.expenses[0].category
                      : `${hoveredPoint.expenses.length} movimientos`}
                  </p>
                )}
              </div>
            )}

            <svg
              viewBox={`0 0 ${svgWidth} ${svgHeight}`}
              className="h-auto w-full select-none"
              role="img"
              aria-label="Gráfico de actividad diaria durante noviembre de 2026"
              onMouseLeave={() => setHoveredDay(null)}
            >
              <defs>
                <linearGradient id="purpleAreaGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={activeAccentColor} stopOpacity="0.32" />
                  <stop offset="100%" stopColor={activeAccentColor} stopOpacity="0.0" />
                </linearGradient>
              </defs>

              {yTicks.map((tick) => {
                const y = yForValue(tick);
                return (
                  <g key={tick}>
                    <line
                      x1={padLeft}
                      y1={y}
                      x2={svgWidth - padRight}
                      y2={y}
                      stroke={tick === 0 ? 'rgba(255,255,255,0.16)' : 'rgba(255,255,255,0.06)'}
                      strokeWidth={1}
                    />
                    <text
                      x={padLeft - 8}
                      y={y + 4}
                      textAnchor="end"
                      className="fill-slate-400 text-[11px] tabular-nums"
                      style={{ fontFamily: 'var(--font-mono)' }}
                    >
                      {formatCOPCompact(tick)}
                    </text>
                  </g>
                );
              })}

              {averageDaily > 0 && (
                <g>
                  <line
                    x1={padLeft}
                    y1={avgY}
                    x2={svgWidth - padRight}
                    y2={avgY}
                    stroke="#64748B"
                    strokeWidth={1}
                    strokeDasharray="4 4"
                  />
                  <text
                    x={svgWidth - padRight}
                    y={avgY - 6}
                    textAnchor="end"
                    className="fill-slate-400 text-[10px] font-medium"
                  >
                    Promedio {formatCOPCompact(Math.round(averageDaily))}
                  </text>
                </g>
              )}

              {chartMode === 'barras' &&
                series.map((point) => {
                  const cx = padLeft + (point.day - 0.5) * slotWidth;
                  const isActive = activeDisplayDay === point.day;
                  const isFuture = point.day > maxRecordedDay;
                  const barHeight =
                    point.amount > 0
                      ? Math.max(4, padTop + plotHeight - yForValue(point.amount))
                      : 0;
                  const barY = padTop + plotHeight - barHeight;
                  const fillColor = isActive
                    ? '#A796FF'
                    : point.amount > 0
                      ? activeAccentColor
                      : 'rgba(255,255,255,0.10)';

                  return (
                    <g
                      key={point.day}
                      className="cursor-pointer"
                      onMouseEnter={() => setHoveredDay(point.day)}
                      onClick={() => setSelectedDay(point.day)}
                    >
                      <rect
                        x={cx - slotWidth / 2}
                        y={padTop}
                        width={slotWidth}
                        height={plotHeight + 22}
                        fill="transparent"
                      />
                      {isActive && (
                        <rect
                          x={cx - slotWidth * 0.42}
                          y={padTop}
                          width={slotWidth * 0.84}
                          height={plotHeight}
                          rx={4}
                          fill="rgba(91, 61, 245, 0.12)"
                        />
                      )}
                      {point.amount > 0 ? (
                        <rect
                          x={cx - barWidth / 2}
                          y={barY}
                          width={barWidth}
                          height={barHeight}
                          rx={3.5}
                          fill={fillColor}
                          opacity={isActive ? 1 : 0.92}
                        />
                      ) : (
                        <rect
                          x={cx - barWidth / 2}
                          y={padTop + plotHeight - 3}
                          width={barWidth}
                          height={3}
                          rx={1.5}
                          fill={isFuture ? 'rgba(255,255,255,0.08)' : 'rgba(255,255,255,0.14)'}
                        />
                      )}
                    </g>
                  );
                })}

              {chartMode === 'linea' && (
                <g>
                  {areaPath && <path d={areaPath} fill="url(#purpleAreaGrad)" />}
                  {linePath && (
                    <path
                      d={linePath}
                      fill="none"
                      stroke={activeAccentColor}
                      strokeWidth={2.25}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  )}
                  {series.map((point) => {
                    const cx = padLeft + (point.day - 0.5) * slotWidth;
                    const cy = yForValue(point.amount);
                    const isActive = activeDisplayDay === point.day;
                    const isRecorded = point.day <= maxRecordedDay;

                    return (
                      <g
                        key={point.day}
                        className="cursor-pointer"
                        onMouseEnter={() => setHoveredDay(point.day)}
                        onClick={() => setSelectedDay(point.day)}
                      >
                        <rect
                          x={cx - slotWidth / 2}
                          y={padTop}
                          width={slotWidth}
                          height={plotHeight + 22}
                          fill="transparent"
                        />
                        {isActive && (
                          <line
                            x1={cx}
                            y1={padTop}
                            x2={cx}
                            y2={padTop + plotHeight}
                            stroke="rgba(255,255,255,0.22)"
                            strokeWidth={1}
                            strokeDasharray="3 3"
                          />
                        )}
                        {isRecorded && (
                          <circle
                            cx={cx}
                            cy={cy}
                            r={isActive ? 5.5 : point.amount > 0 ? 3.5 : 2}
                            fill={isActive ? '#FFFFFF' : '#131A2B'}
                            stroke={isActive ? '#A796FF' : activeAccentColor}
                            strokeWidth={2}
                          />
                        )}
                      </g>
                    );
                  })}
                </g>
              )}

              {/* Visible X-Axis Ticks */}
              {series.map((point) => {
                const showTick =
                  point.day === 1 ||
                  point.day % 2 === 1 ||
                  point.day === 30 ||
                  point.day === activeDisplayDay;
                if (!showTick) return null;
                const cx = padLeft + (point.day - 0.5) * slotWidth;
                const isActive = point.day === activeDisplayDay;

                return (
                  <text
                    key={`label-${point.day}`}
                    x={cx}
                    y={padTop + plotHeight + 16}
                    textAnchor="middle"
                    className={`text-[10.5px] tabular-nums ${
                      isActive ? 'fill-[#A796FF] font-bold' : 'fill-slate-400'
                    }`}
                    style={{ fontFamily: 'var(--font-mono)' }}
                  >
                    {point.day}
                  </text>
                );
              })}

              {/* Explicit Visible X-Axis Label */}
              <text
                x={padLeft + plotWidth / 2}
                y={svgHeight - 6}
                textAnchor="middle"
                className="fill-slate-300 text-[11px] font-medium"
              >
                Días del mes (Noviembre 2026)
              </text>
            </svg>
          </div>
        </div>
      </div>

      {/* Category Breakdown */}
      <div className="mt-5 border-t border-white/10 pt-4">
        <div className="flex items-center justify-between gap-2">
          <h3 className="font-display text-sm font-semibold text-white">
            Gasto acumulado por categoría
          </h3>
          {selectedCategory !== 'Todas' && (
            <button
              type="button"
              onClick={() => onSelectCategory('Todas')}
              className="text-xs font-medium text-[#9B87FF] hover:underline"
            >
              Ver todas
            </button>
          )}
        </div>

        <div className="mt-3 space-y-2.5">
          {categoryTotals.map((item) => {
            const isSelected = selectedCategory === item.category;
            return (
              <button
                key={item.category}
                type="button"
                onClick={() =>
                  onSelectCategory(isSelected ? 'Todas' : item.category)
                }
                className={`block w-full rounded-lg px-2 py-1.5 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5B3DF5] ${
                  isSelected ? 'bg-[#5B3DF5]/15' : 'hover:bg-white/5'
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span
                    className={`font-medium ${
                      isSelected ? 'text-[#A796FF]' : 'text-slate-300'
                    }`}
                  >
                    {item.category}
                  </span>
                  <span className="font-mono font-semibold text-white tabular-nums">
                    {formatCOP(item.total)}{' '}
                    <span className="font-normal text-slate-400">
                      ({formatPercentage(item.share)})
                    </span>
                  </span>
                </div>
                <div className="relative mt-1.5 h-1.5 w-full rounded-full bg-white/10">
                  <div
                    style={{ width: `${Math.min(100, item.share)}%` }}
                    className="relative h-full rounded-full bg-[#5B3DF5]"
                  >
                    <span
                      aria-hidden="true"
                      className="absolute -right-1 top-1/2 h-2.5 w-2.5 -translate-y-1/2 rounded-full border-2 border-[#131A2B] bg-[#A796FF]"
                    />
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
