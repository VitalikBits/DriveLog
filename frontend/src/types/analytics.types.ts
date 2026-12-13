// Параметри фільтрації аналітики за періодом
export interface AnalyticsParams {
  from?: string;
  to?: string;
}

// Структура відповіді API аналітики
export interface Analytics {
  total_cost: number;
  fuel_cost: number;
  service_cost: number;
  parts_cost: number;
  current_mileage: number;
  cost_per_km?: number | null;
}