import { apiClient } from '../api/client';
import type { Analytics, AnalyticsParams } from '../types/analytics.types';

export const analyticsService = {
  // Отримати аналітику витрат для конкретного автомобіля
  async getAnalytics(
    vehicleId: string,
    params: AnalyticsParams = {}
  ): Promise<Analytics> {
    const response = await apiClient.get<Analytics>(
      `/vehicles/${vehicleId}/analytics`,
      { params }
    );

    return response.data;
  },
};