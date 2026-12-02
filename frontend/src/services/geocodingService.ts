import type { GeocodingResult } from '../types/places.types';

// URL сервісу геокодування
const GEOCODING_URL =
  'https://nominatim.openstreetmap.org/search';

// Мінімальний інтервал між запитами
const REQUEST_INTERVAL = 1100;

// Максимальна кількість записів у кеші
const CACHE_LIMIT = 100;

// Максимальна кількість результатів для користувача
const RESULT_LIMIT = 5;

// Структура адреси Nominatim
interface NominatimAddress {
  house_number?: string;
  road?: string;
  pedestrian?: string;
  residential?: string;
  city?: string;
  town?: string;
  village?: string;
  municipality?: string;
  country?: string;
}

// Структура відповіді Nominatim
interface NominatimPlace {
  place_id: number;
  lat: string;
  lon: string;
  name?: string;
  display_name: string;
  category?: string;
  type?: string;
  addresstype?: string;
  address?: NominatimAddress;
}

// Кеш результатів пошуку
const searchCache = new Map<string, GeocodingResult[]>();

// Час останнього запиту
let lastRequestTime = 0;

// Захист від одночасних запитів
let isRequestInProgress = false;

// Нормалізація тексту для порівняння
function normalizeText(value: string): string {
  return value
    .trim()
    .replace(/\s+/g, ' ')
    .toLocaleLowerCase('uk-UA');
}

// Формування короткої назви результату
function getPlaceName(place: NominatimPlace): string {
  const name = place.name?.trim();

  // Зберігаємо власну назву об'єкта
  if (name) {
    return name;
  }

  const address = place.address;

  const street =
    address?.road ||
    address?.pedestrian ||
    address?.residential;

  const houseNumber = address?.house_number;

  // Формуємо назву вулиці з номером будинку
  if (street) {
    return houseNumber
      ? `${street}, ${houseNumber}`
      : street;
  }

  // Резервний варіант для відповіді без деталей адреси
  const parts = place.display_name
    .split(',')
    .map((part) => part.trim())
    .filter(Boolean);

  if (
    parts.length >= 2 &&
    /^\d/.test(parts[0])
  ) {
    return `${parts[1]}, ${parts[0]}`;
  }

  return parts[0] || place.display_name;
}

// Визначення пріоритету результату
function getPlacePriority(place: NominatimPlace): number {
  // Будівлі та адресні точки мають перевагу
  if (
    place.category === 'building' ||
    place.addresstype === 'building' ||
    place.addresstype === 'house'
  ) {
    return 3;
  }

  // Іменовані об'єкти
  if (place.name?.trim()) {
    return 2;
  }

  // Інші географічні об'єкти
  return 1;
}

// Обробка результатів геокодування
function prepareResults(
  data: NominatimPlace[]
): GeocodingResult[] {
  const uniquePlaces = new Map<string, NominatimPlace>();

  for (const place of data) {
    const lat = Number(place.lat);
    const lon = Number(place.lon);

    // Перевірка координат та адреси
    if (
      !place.lat?.trim() ||
      !place.lon?.trim() ||
      !Number.isFinite(lat) ||
      !Number.isFinite(lon) ||
      Math.abs(lat) > 90 ||
      Math.abs(lon) > 180 ||
      !place.display_name?.trim()
    ) {
      continue;
    }

    const name = normalizeText(place.name || '');
    const address = normalizeText(place.display_name);

    // Безіменні об'єкти за однаковою адресою
    // об'єднуємо в один результат
    const key = `${name}|${address}`;

    const existingPlace = uniquePlaces.get(key);

    // Залишаємо результат із вищим пріоритетом
    if (
      !existingPlace ||
      getPlacePriority(place) >
        getPlacePriority(existingPlace)
    ) {
      uniquePlaces.set(key, place);
    }
  }

  // Перетворення на внутрішній тип DriveLog
  return Array.from(uniquePlaces.values())
    .slice(0, RESULT_LIMIT)
    .map((place) => ({
      id: String(place.place_id),
      name: getPlaceName(place),
      displayName: place.display_name,
      lat: Number(place.lat),
      lon: Number(place.lon),
    }));
}

// Ручний пошук адреси
export async function searchAddress(
  address: string
): Promise<GeocodingResult[]> {
  const query = address.trim();

  // Перевірка введеної адреси
  if (query.length < 3) {
    throw new Error('Введіть щонайменше 3 символи.');
  }

  const cacheKey = normalizeText(query);

  // Використання кешованого результату
  const cachedResult = searchCache.get(cacheKey);

  if (cachedResult !== undefined) {
    return cachedResult;
  }

  // Заборона паралельних запитів
  if (isRequestInProgress) {
    throw new Error('Пошук адреси вже виконується.');
  }

  isRequestInProgress = true;

  try {
    // Дотримання мінімального інтервалу
    const elapsed = Date.now() - lastRequestTime;

    if (elapsed < REQUEST_INTERVAL) {
      await new Promise<void>((resolve) => {
        setTimeout(resolve, REQUEST_INTERVAL - elapsed);
      });
    }

    // Формування параметрів запиту
    const params = new URLSearchParams({
      q: query,
      format: 'jsonv2',
      limit: '5',
      addressdetails: '1',
      'accept-language': 'uk',
    });

    lastRequestTime = Date.now();

    const response = await fetch(
      `${GEOCODING_URL}?${params.toString()}`,
      {
        headers: {
          Accept: 'application/json',
        },
        referrerPolicy: 'strict-origin-when-cross-origin',
        signal: AbortSignal.timeout(15000),
      }
    );

    if (!response.ok) {
      throw new Error(
        'Сервіс пошуку адрес тимчасово недоступний.'
      );
    }

    const data: NominatimPlace[] = await response.json();

    // Усунення дублікатів та форматування результатів
    const results = prepareResults(data);

    // Обмеження розміру кешу
    if (searchCache.size >= CACHE_LIMIT) {
      const oldestKey = searchCache.keys().next().value;

      if (oldestKey !== undefined) {
        searchCache.delete(oldestKey);
      }
    }

    // Збереження результатів у кеші
    searchCache.set(cacheKey, results);

    return results;
  } catch {
    throw new Error(
      'Не вдалося виконати пошук адреси. Спробуйте пізніше.'
    );
  } finally {
    isRequestInProgress = false;
  }
}