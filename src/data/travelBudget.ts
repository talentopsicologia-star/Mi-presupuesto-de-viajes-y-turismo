export type ExpenseCategory =
  | 'Alimentación'
  | 'Transporte'
  | 'Guías de Turismo'
  | 'Compras personales'
  | 'Ingreso a Eventos';

export type IncomeCategory =
  | 'Salario'
  | 'Trabajo independiente'
  | 'Negocio'
  | 'Inversiones'
  | 'Regalo'
  | 'Bonificación'
  | 'Reembolso'
  | 'Otro';

export type PaymentMethod =
  | 'Efectivo'
  | 'Cuenta bancaria'
  | 'Nequi'
  | 'Daviplata'
  | 'Tarjeta'
  | 'Otro';

export type MovementType = 'expense' | 'income';

export interface TravelExpense {
  id: string;
  type: 'expense';
  day: number;
  dateLabel: string;
  fullDate: string;
  isoDate: string;
  category: ExpenseCategory;
  description: string;
  amount: number; // in COP
}

export interface TravelIncome {
  id: string;
  type: 'income';
  day: number;
  dateLabel: string;
  fullDate: string;
  isoDate: string;
  category: IncomeCategory;
  description: string;
  paymentMethod: PaymentMethod;
  notes?: string;
  amount: number; // in COP
}

export type TravelMovement = TravelExpense | TravelIncome;

export interface DailySpendPoint {
  day: number;
  shortLabel: string;
  dateLabel: string;
  amount: number;
  expenses: TravelExpense[];
}

export const TRIP_MONTH_LABEL = 'Noviembre 2026';
export const TRIP_CONTEXT_LABEL = 'Viaje de Turismo · Ruta Caribe y Patrimonio';
export const INITIAL_MONTHLY_TRAVEL_BUDGET_COP = 3500000;
export const DAYS_IN_MONTH = 30;
export const CURRENT_TRIP_DAY = 22;

export const CATEGORIES: ExpenseCategory[] = [
  'Alimentación',
  'Transporte',
  'Guías de Turismo',
  'Compras personales',
  'Ingreso a Eventos',
];

export const INCOME_CATEGORIES: IncomeCategory[] = [
  'Salario',
  'Trabajo independiente',
  'Negocio',
  'Inversiones',
  'Regalo',
  'Bonificación',
  'Reembolso',
  'Otro',
];

export const PAYMENT_METHODS: PaymentMethod[] = [
  'Efectivo',
  'Cuenta bancaria',
  'Nequi',
  'Daviplata',
  'Tarjeta',
  'Otro',
];

export const CATEGORY_STYLES: Record<
  ExpenseCategory,
  {
    color: string;
    softBg: string;
    textColor: string;
    barClass: string;
  }
> = {
  Alimentación: {
    color: '#2DD4BF',
    softBg: 'bg-teal-500/15',
    textColor: 'text-teal-300',
    barClass: 'bg-teal-400',
  },
  Transporte: {
    color: '#38BDF8',
    softBg: 'bg-sky-500/15',
    textColor: 'text-sky-300',
    barClass: 'bg-sky-400',
  },
  'Guías de Turismo': {
    color: '#FBBF24',
    softBg: 'bg-amber-500/15',
    textColor: 'text-amber-300',
    barClass: 'bg-amber-400',
  },
  'Compras personales': {
    color: '#818CF8',
    softBg: 'bg-indigo-500/15',
    textColor: 'text-indigo-300',
    barClass: 'bg-indigo-400',
  },
  'Ingreso a Eventos': {
    color: '#FB7185',
    softBg: 'bg-rose-500/15',
    textColor: 'text-rose-300',
    barClass: 'bg-rose-400',
  },
};

export const INITIAL_RECORDED_EXPENSES: TravelExpense[] = [
  {
    id: 'mov-01',
    type: 'expense',
    day: 1,
    dateLabel: '1 nov',
    fullDate: '1 nov 2026',
    isoDate: '2026-11-01',
    category: 'Transporte',
    description: 'Bus intermunicipal de llegada y traslado',
    amount: 145000,
  },
  {
    id: 'mov-02',
    type: 'expense',
    day: 2,
    dateLabel: '2 nov',
    fullDate: '2 nov 2026',
    isoDate: '2026-11-02',
    category: 'Alimentación',
    description: 'Almuerzo regional y café de origen',
    amount: 82500,
  },
  {
    id: 'mov-03',
    type: 'expense',
    day: 3,
    dateLabel: '3 nov',
    fullDate: '3 nov 2026',
    isoDate: '2026-11-03',
    category: 'Guías de Turismo',
    description: 'Recorrido histórico guiado por el centro',
    amount: 165000,
  },
  {
    id: 'mov-04',
    type: 'expense',
    day: 4,
    dateLabel: '4 nov',
    fullDate: '4 nov 2026',
    isoDate: '2026-11-04',
    category: 'Alimentación',
    description: 'Desayuno típico y refrigerio vespertino',
    amount: 54000,
  },
  {
    id: 'mov-05',
    type: 'expense',
    day: 5,
    dateLabel: '5 nov',
    fullDate: '5 nov 2026',
    isoDate: '2026-11-05',
    category: 'Ingreso a Eventos',
    description: 'Museo histórico y mirador panorámico',
    amount: 118000,
  },
  {
    id: 'mov-06',
    type: 'expense',
    day: 6,
    dateLabel: '6 nov',
    fullDate: '6 nov 2026',
    isoDate: '2026-11-06',
    category: 'Transporte',
    description: 'Desplazamientos urbanos del día',
    amount: 38500,
  },
  {
    id: 'mov-07',
    type: 'expense',
    day: 7,
    dateLabel: '7 nov',
    fullDate: '7 nov 2026',
    isoDate: '2026-11-07',
    category: 'Compras personales',
    description: 'Sombrero artesanal y recuerdos locales',
    amount: 192000,
  },
  {
    id: 'mov-08',
    type: 'expense',
    day: 8,
    dateLabel: '8 nov',
    fullDate: '8 nov 2026',
    isoDate: '2026-11-08',
    category: 'Alimentación',
    description: 'Cena típica frente a la bahía',
    amount: 76000,
  },
  {
    id: 'mov-09',
    type: 'expense',
    day: 9,
    dateLabel: '9 nov',
    fullDate: '9 nov 2026',
    isoDate: '2026-11-09',
    category: 'Transporte',
    description: 'Rutas locales en buseta turística',
    amount: 24000,
  },
  {
    id: 'mov-10',
    type: 'expense',
    day: 10,
    dateLabel: '10 nov',
    fullDate: '10 nov 2026',
    isoDate: '2026-11-10',
    category: 'Guías de Turismo',
    description: 'Caminata ecológica con guía certificado',
    amount: 150000,
  },
  {
    id: 'mov-11',
    type: 'expense',
    day: 11,
    dateLabel: '11 nov',
    fullDate: '11 nov 2026',
    isoDate: '2026-11-11',
    category: 'Alimentación',
    description: 'Almuerzo criollo y jugos naturales',
    amount: 94000,
  },
  {
    id: 'mov-12',
    type: 'expense',
    day: 12,
    dateLabel: '12 nov',
    fullDate: '12 nov 2026',
    isoDate: '2026-11-12',
    category: 'Ingreso a Eventos',
    description: 'Noche cultural y muestra folclórica',
    amount: 110000,
  },
  {
    id: 'mov-13',
    type: 'expense',
    day: 13,
    dateLabel: '13 nov',
    fullDate: '13 nov 2026',
    isoDate: '2026-11-13',
    category: 'Transporte',
    description: 'Traslado terrestre hacia nuevo destino',
    amount: 42000,
  },
  {
    id: 'mov-14',
    type: 'expense',
    day: 14,
    dateLabel: '14 nov',
    fullDate: '14 nov 2026',
    isoDate: '2026-11-14',
    category: 'Compras personales',
    description: 'Ropa fresca y artículos de viaje',
    amount: 135000,
  },
  {
    id: 'mov-15',
    type: 'expense',
    day: 15,
    dateLabel: '15 nov',
    fullDate: '15 nov 2026',
    isoDate: '2026-11-15',
    category: 'Alimentación',
    description: 'Restaurante tradicional en plaza mayor',
    amount: 64500,
  },
  {
    id: 'mov-16',
    type: 'expense',
    day: 16,
    dateLabel: '16 nov',
    fullDate: '16 nov 2026',
    isoDate: '2026-11-16',
    category: 'Guías de Turismo',
    description: 'Paseo guiado en lancha por islas cercanas',
    amount: 175000,
  },
  {
    id: 'mov-17',
    type: 'expense',
    day: 17,
    dateLabel: '17 nov',
    fullDate: '17 nov 2026',
    isoDate: '2026-11-17',
    category: 'Alimentación',
    description: 'Café especial y cena ligera',
    amount: 49000,
  },
  {
    id: 'mov-18',
    type: 'expense',
    day: 18,
    dateLabel: '18 nov',
    fullDate: '18 nov 2026',
    isoDate: '2026-11-18',
    category: 'Guías de Turismo',
    description: 'Tour guiado Ciudad Amurallada',
    amount: 160000,
  },
  {
    id: 'mov-19',
    type: 'expense',
    day: 19,
    dateLabel: '19 nov',
    fullDate: '19 nov 2026',
    isoDate: '2026-11-19',
    category: 'Ingreso a Eventos',
    description: 'Entrada Castillo San Felipe de Barajas',
    amount: 85000,
  },
  {
    id: 'mov-20',
    type: 'expense',
    day: 20,
    dateLabel: '20 nov',
    fullDate: '20 nov 2026',
    isoDate: '2026-11-20',
    category: 'Compras personales',
    description: 'Mochila artesanal wayúu',
    amount: 125000,
  },
  {
    id: 'mov-21',
    type: 'expense',
    day: 21,
    dateLabel: '21 nov',
    fullDate: '21 nov 2026',
    isoDate: '2026-11-21',
    category: 'Transporte',
    description: 'Traslado en taxi al mirador',
    amount: 32000,
  },
  {
    id: 'mov-22',
    type: 'expense',
    day: 22,
    dateLabel: '22 nov',
    fullDate: '22 nov 2026',
    isoDate: '2026-11-22',
    category: 'Alimentación',
    description: 'Almuerzo típico en Getsemaní',
    amount: 68500,
  },
];

const SPANISH_MONTHS = [
  'ene',
  'feb',
  'mar',
  'abr',
  'may',
  'jun',
  'jul',
  'ago',
  'sep',
  'oct',
  'nov',
  'dic',
];

export function getTodayIsoDate(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function formatIsoDateSpanish(isoDate: string): {
  day: number;
  dateLabel: string;
  fullDate: string;
} {
  const parts = isoDate.split('-').map(Number);
  if (parts.length !== 3 || parts.some((n) => Number.isNaN(n))) {
    return {
      day: CURRENT_TRIP_DAY,
      dateLabel: `${CURRENT_TRIP_DAY} nov`,
      fullDate: `${CURRENT_TRIP_DAY} nov 2026`,
    };
  }
  const [year, month, day] = parts;
  const monthLabel = SPANISH_MONTHS[Math.max(0, Math.min(11, month - 1))];
  return {
    day,
    dateLabel: `${day} ${monthLabel}`,
    fullDate: `${day} ${monthLabel} ${year}`,
  };
}

export function formatMovementDateDisplay(movement: TravelMovement): string {
  if (movement.isoDate === getTodayIsoDate()) {
    return 'Hoy';
  }
  return movement.fullDate;
}

export function formatCOP(amount: number): string {
  const rounded = Math.round(amount);
  const formatted = Math.abs(rounded)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `${rounded < 0 ? '-' : ''}$${formatted} COP`;
}

export function formatCOPDigitsLive(rawDigits: string): string {
  const digits = rawDigits.replace(/[^\d]/g, '');
  if (!digits) return '';
  const cleaned = digits.replace(/^0+(?=\d)/, '');
  const formatted = cleaned.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `$${formatted}`;
}

export function formatCOPCompact(amount: number): string {
  if (Math.abs(amount) >= 1000000) {
    const millions = (amount / 1000000).toFixed(1).replace('.', ',');
    return `$${millions}M`;
  }
  if (Math.abs(amount) >= 1000) {
    return `$${Math.round(amount / 1000)}k`;
  }
  return `$${amount}`;
}

export function formatPercentage(value: number): string {
  return `${value.toFixed(1).replace('.', ',')}%`;
}

export function sortMovementsNewestFirst(
  movements: TravelMovement[]
): TravelMovement[] {
  return [...movements]
    .reverse()
    .sort((a, b) => b.isoDate.localeCompare(a.isoDate));
}

export function buildMonthlyDailySeries(
  expenses: TravelExpense[],
  categoryFilter: ExpenseCategory | 'Todas'
): DailySpendPoint[] {
  const filtered =
    categoryFilter === 'Todas'
      ? expenses
      : expenses.filter((item) => item.category === categoryFilter);

  const byDay = new Map<number, TravelExpense[]>();
  for (const exp of filtered) {
    const existing = byDay.get(exp.day) ?? [];
    existing.push(exp);
    byDay.set(exp.day, existing);
  }

  const points: DailySpendPoint[] = [];
  for (let day = 1; day <= DAYS_IN_MONTH; day += 1) {
    const dayExpenses = byDay.get(day) ?? [];
    const total = dayExpenses.reduce((sum, item) => sum + item.amount, 0);
    points.push({
      day,
      shortLabel: `${day}`,
      dateLabel: `${day} nov 2026`,
      amount: total,
      expenses: dayExpenses,
    });
  }
  return points;
}
