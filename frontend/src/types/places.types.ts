// Категорії автомобільних об'єктів
export type PlaceCategory =
  | 'SERVICE'
  | 'GAS_STATION'
  | 'CAR_WASH'
  | 'PARTS_SHOP'
  | 'CHARGING_STATION';

// Категорії для фільтрації на фронтенді
export type PlaceCategoryFilter = 'ALL' | PlaceCategory;

// Географічні координати
export interface Coordinates {
  lat: number;
  lon: number;
}

// Автомобільний об'єкт, отриманий від бекенду
export interface Place {
  id: string;
  name: string;
  category: PlaceCategory;
  address: string;
  latitude: number;
  longitude: number;
  distance_km: number;
  phone: string | null;
  rating: number | null;
}

// Параметри запиту до GET /api/places
export interface PlacesParams extends Coordinates {
  radius_km?: number;
  category?: PlaceCategory;
  q?: string;
}

// Доступні радіуси пошуку в інтерфейсі
export type SearchRadius = 1 | 3 | 5 | 10 | 20 | 50;

// Результат ручного пошуку адреси
export interface GeocodingResult extends Coordinates {
  id: string;
  name: string;
  displayName: string;
}

// Джерело координат центру пошуку
export type LocationSource = 'geolocation' | 'manual';

// Поточний центр пошуку
export interface SearchLocation extends Coordinates {
  source: LocationSource;
  label: string;
}