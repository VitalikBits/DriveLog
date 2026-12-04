import { buildGeoapifyUrl, normalizeGeoapifyPlaces, GEOAPIFY_CATEGORIES } from '../utils/places.js';

const CACHE_TTL_MS = 5 * 60 * 1000;
const MAX_CACHE_ENTRIES = 100;
const cache = new Map();

export class PlacesProviderError extends Error {
  constructor(message = 'Maps provider is temporarily unavailable') {
    super(message);
    this.name = 'PlacesProviderError';
  }
}

function timeoutMs() {
  const raw = Number(process.env.GEOAPIFY_TIMEOUT_MS);
  return Number.isInteger(raw) && raw >= 3000 && raw <= 60000 ? raw : 15000;
}

function placesLimit() {
  const raw = Number(process.env.GEOAPIFY_PLACES_LIMIT);
  return Number.isInteger(raw) && raw >= 20 && raw <= 500 ? raw : 100;
}

/** Fetch real Geoapify POIs, exposing only the unchanged DriveLog Place fields. */
export async function fetchPlaces(query, {
  fetchImpl = globalThis.fetch,
  now = Date.now(),
  apiKey = process.env.GEOAPIFY_API_KEY,
} = {}) {
  if (!apiKey?.trim()) {
    console.warn('[DriveLog Maps] GEOAPIFY_API_KEY is not configured');
    throw new PlacesProviderError();
  }
  const cacheKey = JSON.stringify([query, apiKey]);
  const saved = cache.get(cacheKey);
  if (saved && saved.expires > now) return saved.data;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs());
  try {
    // Fetch every category independently when no category is selected.
    // A single mixed response with `limit` could omit charging stations entirely.
    const categories = query.category ? [query.category] : Object.keys(GEOAPIFY_CATEGORIES);
    const responses = await Promise.all(categories.map(async category => {
      const response = await fetchImpl(buildGeoapifyUrl({ ...query, category }, apiKey, placesLimit()), {
        method: 'GET',
        headers: { Accept: 'application/json' },
        signal: controller.signal,
      });
      if (!response.ok) {
        console.warn(`[DriveLog Maps] Geoapify ${category} returned HTTP ${response.status}`);
        throw new PlacesProviderError();
      }
      const payload = await response.json();
      if (payload?.type !== 'FeatureCollection' || !Array.isArray(payload.features)) {
        console.warn(`[DriveLog Maps] Invalid Geoapify response for ${category}`);
        throw new PlacesProviderError();
      }
      return payload.features;
    }));
    // Normalize once: dedupe places across categories and globally sort by distance.
    const places = normalizeGeoapifyPlaces(responses.flat(), query);
    if (cache.size >= MAX_CACHE_ENTRIES) cache.delete(cache.keys().next().value);
    cache.set(cacheKey, { data: places, expires: now + CACHE_TTL_MS });
    return places;
  } catch (error) {
    if (error instanceof PlacesProviderError) throw error;
    console.warn(`[DriveLog Maps] Geoapify request failed: ${error?.name === 'AbortError' ? 'timeout' : 'network or JSON error'}`);
    throw new PlacesProviderError();
  } finally {
    clearTimeout(timer);
  }
}
