
// Категорії технічного обслуговування
export type ServiceCategory =
  | 'OIL'
  | 'BRAKES'
  | 'SUSPENSION'
  | 'PARTS'
  | 'LABOR'
  | 'OTHER';

// Запис обслуговування, отриманий від бекенду
export interface ServiceLog {
  id: string;
  vehicle_id: string;
  date: string;
  mileage: number;
  category: ServiceCategory;
  description: string | null;
  service_location: string | null;
  parts_cost: number;
  labor_cost: number;
  total_cost: number;
  resets_maintenance_interval: boolean;
  created_at: string;
  updated_at: string;
}

// Дані для створення запису обслуговування
export interface CreateServiceLogPayload {
  date: string;
  mileage: number;
  category: ServiceCategory;
  description?: string | null;
  service_location?: string | null;
  parts_cost: number;
  labor_cost: number;
  resets_maintenance_interval?: boolean;
}

// Дані для редагування запису обслуговування
export interface UpdateServiceLogPayload {
  category?: ServiceCategory;
  description?: string | null;
  service_location?: string | null;
  parts_cost?: number;
  labor_cost?: number;
  resets_maintenance_interval?: boolean;
}

// Стан наступного технічного обслуговування
export interface MaintenanceStatus {
  current_mileage: number;
  last_maintenance_mileage: number | null;
  interval_km: number;
  km_until_next_service: number;
  needs_service: boolean;
}
