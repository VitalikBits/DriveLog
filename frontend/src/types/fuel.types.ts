// Дані для додавання нової заправки
export interface FuelInput {
  date: string; // Формат "YYYY-MM-DD"
  mileage: number;
  liters: number;
  price_per_liter: number;
  cost: number;
  is_full_tank: boolean;
  fuel_type?: string | null; // наприклад, "A-95"
  station?: string | null;   // наприклад, "OKKO"
}

// Повна структура логу заправки від бекенда
export interface FuelLog {
  id: string;
  vehicle_id: string;
  date: string;
  mileage: number;
  liters: number;
  price_per_liter: number | null;
  cost: number;
  is_full_tank: boolean;
  fuel_type: string | null;
  station: string | null;
  consumption_l_per_100km: number | null; // null, якщо розрахунок неможливий (наприклад, неповний бак)
  created_at: string;
}