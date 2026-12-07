import {
  Bus,
  Compass,
  ShoppingBag,
  Ticket,
  Utensils,
} from 'lucide-react';
import { CATEGORY_STYLES, ExpenseCategory } from '../data/travelBudget';

interface CategoryIconProps {
  category?: ExpenseCategory;
  isIncome?: boolean;
  size?: 'sm' | 'md';
}

export function CategoryIcon({
  category,
  isIncome = false,
  size = 'md',
}: CategoryIconProps) {
  const boxClass = size === 'sm' ? 'h-8 w-8 rounded-full' : 'h-10 w-10 rounded-full';
  const iconClass = size === 'sm' ? 'h-4 w-4' : 'h-[18px] w-[18px]';

  if (isIncome) {
    return (
      <div
        className={`flex shrink-0 items-center justify-center ${boxClass} bg-emerald-500/15 text-emerald-400 ring-1 ring-emerald-500/30`}
        aria-hidden="true"
      >
        <span className={size === 'sm' ? 'text-sm' : 'text-base'}>💰</span>
      </div>
    );
  }

  const resolvedCategory: ExpenseCategory = category ?? 'Alimentación';
  const style = CATEGORY_STYLES[resolvedCategory];

  const renderIcon = () => {
    switch (resolvedCategory) {
      case 'Alimentación':
        return <Utensils className={iconClass} strokeWidth={1.8} aria-hidden="true" />;
      case 'Transporte':
        return <Bus className={iconClass} strokeWidth={1.8} aria-hidden="true" />;
      case 'Guías de Turismo':
        return <Compass className={iconClass} strokeWidth={1.8} aria-hidden="true" />;
      case 'Compras personales':
        return <ShoppingBag className={iconClass} strokeWidth={1.8} aria-hidden="true" />;
      case 'Ingreso a Eventos':
        return <Ticket className={iconClass} strokeWidth={1.8} aria-hidden="true" />;
    }
  };

  return (
    <div
      className={`flex shrink-0 items-center justify-center ${boxClass} ${style.softBg} ${style.textColor}`}
    >
      {renderIcon()}
    </div>
  );
}
