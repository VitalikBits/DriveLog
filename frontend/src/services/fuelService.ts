import { apiClient } from '../api/client';
import type { FuelLog, FuelInput } from '../types/fuel.types';

export const fuelService = {
  // Отримати список усіх заправок для конкретного автомобіля
  async getFuelLogs(vehicleId: string): Promise<FuelLog[]> {
    const response = await apiClient.get<FuelLog[]>(`/vehicles/${vehicleId}/fuel-logs`);
    return response.data;
  },

  // Додати новий лог заправки
  async addFuelLog(vehicleId: string, data: FuelInput): Promise<FuelLog> {
    const response = await apiClient.post<FuelLog>(`/vehicles/${vehicleId}/fuel-logs`, data);
    return response.data;
  },
};