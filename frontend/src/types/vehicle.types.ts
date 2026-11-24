// Тип палива (включаючи ELECTRIC)
export type FuelType = 'PETROL' | 'DIESEL' | 'LPG' | 'HYBRID' | 'ELECTRIC';

// Дані для створення автомобіля
export interface VehicleInput {
  brand: string;
  model: string;
  year: number;
  fuel_type: FuelType;
  engine_volume?: number | null; // null або 0 для електрокарів
  initial_mileage: number;
  photo_url?: string | null;
}

// Дані для оновлення автомобіля (safe fields)
export interface VehiclePatch {
  brand?: string;
  model?: string;
  year?: number;
  fuel_type?: FuelType;
  engine_volume?: number | null;
  photo_url?: string | null;
}

// Повна структура автомобіля від бекенда
export interface Vehicle {
  id: string;
  user_id: string;
  brand: string;
  model: string;
  year: number;
  fuel_type: FuelType;
  engine_volume: number | null;
  initial_mileage: number;
  current_mileage: number;
  photo_url: string | null;
  created_at: string;
  updated_at: string;
}