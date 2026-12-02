import { apiClient } from '../api/client';
import type { Place, PlacesParams } from '../types/places.types';

// Отримання автомобільних об'єктів поблизу
export async function getPlaces(
  params: PlacesParams,
  signal?: AbortSignal
): Promise<Place[]> {
  const response = await apiClient.get<Place[]>('/places', {
    params,
    signal,
  });

  return response.data;
}