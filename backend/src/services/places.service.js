import { buildGeoapifyUrl, normalizeGeoapifyPlaces } from '../utils/places.js';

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
    const response = await fetchImpl(buildGeoapifyUrl(query, apiKey, placesLimit()), {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal: controller.signal,
    });
    if (!response.ok) {
      // Never log response URL: it contains the private apiKey.
      console.warn(`[DriveLog Maps] Geoapify returned HTTP ${response.status}`);
      throw new PlacesProviderError();
    }
    const payload = await response.json();
    if (payload?.type !== 'FeatureCollection' || !Array.isArray(payload.features)) {
      console.warn('[DriveLog Maps] Geoapify returned an invalid Places response');
      throw new PlacesProviderError();
    }
    const places = normalizeGeoapifyPlaces(payload.features, query);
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
