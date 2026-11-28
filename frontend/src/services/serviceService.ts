
import { apiClient } from '../api/client';
import type {
  ServiceLog,
  CreateServiceLogPayload,
  UpdateServiceLogPayload,
  MaintenanceStatus,
} from '../types/service.types';

export const serviceService = {
  // Отримати історію обслуговування конкретного автомобіля
  async getServiceLogs(vehicleId: string): Promise<ServiceLog[]> {
    const response = await apiClient.get<ServiceLog[]>(
      `/vehicles/${vehicleId}/service-logs`
    );
    return response.data;
  },

  // Додати новий запис обслуговування
  async addServiceLog(
    vehicleId: string,
    data: CreateServiceLogPayload
  ): Promise<ServiceLog> {
    const response = await apiClient.post<ServiceLog>(
      `/vehicles/${vehicleId}/service-logs`,
      data
    );
    return response.data;
  },

  // Оновити дозволені поля запису обслуговування
  async updateServiceLog(
    vehicleId: string,
    logId: string,
    data: UpdateServiceLogPayload
  ): Promise<ServiceLog> {
    const response = await apiClient.patch<ServiceLog>(
      `/vehicles/${vehicleId}/service-logs/${logId}`,
      data
    );
    return response.data;
  },

  // Отримати стан наступного технічного обслуговування
  async getMaintenanceStatus(
    vehicleId: string
  ): Promise<MaintenanceStatus> {
    const response = await apiClient.get<MaintenanceStatus>(
      `/vehicles/${vehicleId}/maintenance`
    );
    return response.data;
  },
};
