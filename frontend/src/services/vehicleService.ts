import { apiClient } from '../api/client';
import type { Vehicle, VehicleInput, VehiclePatch } from '../types/vehicle.types';

export const vehicleService = {
  // Отримати список власних автомобілів
  async getVehicles(): Promise<Vehicle[]> {
    const response = await apiClient.get<Vehicle[]>('/vehicles');
    return response.data;
  },

  // Створити новий автомобіль
  async createVehicle(data: VehicleInput): Promise<Vehicle> {
    const response = await apiClient.post<Vehicle>('/vehicles', data);
    return response.data;
  },

  // Отримати деталі конкретного автомобіля за ID
  async getVehicleById(id: string): Promise<Vehicle> {
    const response = await apiClient.get<Vehicle>(`/vehicles/${id}`);
    return response.data;
  },

  // Оновити характеристики автомобіля
  async updateVehicle(id: string, data: VehiclePatch): Promise<Vehicle> {
    const response = await apiClient.patch<Vehicle>(`/vehicles/${id}`, data);
    return response.data;
  },

  // Видалити автомобіль та залежні логи (каскадно)
  async deleteVehicle(id: string): Promise<void> {
    await apiClient.delete(`/vehicles/${id}`);
  },
};