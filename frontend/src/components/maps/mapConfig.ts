import { Wrench, Fuel, Bubbles, Settings } from 'lucide-react';

import type {
  PlaceCategory,
  PlaceCategoryFilter,
  SearchRadius,
} from '../../types/places.types';

// Конфігурація автомобільних об'єктів
export const PLACE_CATEGORIES = {
  SERVICE: {
    label: 'СТО',
    fullLabel: 'Станція технічного обслуговування',
    color: '#94132F',
    background: '#FCE7EB',
    icon: Wrench,
  },

  GAS_STATION: {
    label: 'АЗС',
    fullLabel: 'Автозаправна станція',
    color: '#D97706',
    background: '#FFF0DB',
    icon: Fuel,
  },

  CAR_WASH: {
    label: 'Автомийка',
    fullLabel: 'Автомийка',
    color: '#2563EB',
    background: '#E8F0FF',
    icon: Bubbles,
  },

  PARTS_SHOP: {
    label: 'Автозапчастини',
    fullLabel: 'Магазин автозапчастин',
    color: '#7C3AED',
    background: '#F1E8FF',
    icon: Settings,
  },
} satisfies Record<
  PlaceCategory,
  {
    label: string;
    fullLabel: string;
    color: string;
    background: string;
    icon: typeof Wrench;
  }
>;

// Категорії для панелі фільтрації
export const CATEGORY_FILTERS: {
  value: PlaceCategoryFilter;
  label: string;
}[] = [
  { value: 'ALL', label: 'Усі' },
  { value: 'SERVICE', label: 'СТО' },
  { value: 'GAS_STATION', label: 'АЗС' },
  { value: 'CAR_WASH', label: 'Автомийки' },
  { value: 'PARTS_SHOP', label: 'Автозапчастини' },
];

// Доступні радіуси пошуку
export const SEARCH_RADII: SearchRadius[] = [
  1, 3, 5, 10, 20, 50,
];

// Радіус пошуку за замовчуванням
export const DEFAULT_RADIUS: SearchRadius = 10;