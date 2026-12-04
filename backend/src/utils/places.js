/** Geoapify Places -> DriveLog Place (public API contract). */
export const GEOAPIFY_CATEGORIES = Object.freeze({
  SERVICE: 'service.vehicle.repair',
  GAS_STATION: 'service.vehicle.fuel',
  CHARGING_STATION: 'service.vehicle.charging_station',
  CAR_WASH: 'service.vehicle.car_wash',
  // Geoapify currently groups auto-related retailers under a broad category.
  // We only return true auto-parts shops identified by their OSM shop tag.
  PARTS_SHOP: 'commercial.vehicle',
});

const round = (value, digits = 2) => Number(value.toFixed(digits));
const hasText = value => typeof value === 'string' && value.trim().length > 0;

export function haversineKm(lat1, lon1, lat2, lon2) {
  const r = 6371.0088;
  const rad = degree => degree * Math.PI / 180;
  const dLat = rad(lat2 - lat1);
  const dLon = rad(lon2 - lon1);
  const a = Math.sin(dLat / 2) ** 2 +
    Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 2 * r * Math.asin(Math.min(1, Math.sqrt(a)));
}

export function buildGeoapifyUrl(query, apiKey, limit = 100) {
  const categories = query.category
    ? GEOAPIFY_CATEGORIES[query.category]
    : Object.values(GEOAPIFY_CATEGORIES).join(',');
  if (!categories) throw new Error('Unsupported place category');
  const radiusMetres = Math.round(query.radius_km * 1000);
  const url = new URL('https://api.geoapify.com/v2/places');
  url.searchParams.set('categories', categories);
  url.searchParams.set('filter', `circle:${query.lon},${query.lat},${radiusMetres}`);
  url.searchParams.set('bias', `proximity:${query.lon},${query.lat}`);
  url.searchParams.set('limit', String(limit));
  url.searchParams.set('lang', 'uk');
  url.searchParams.set('apiKey', apiKey);
  return url.toString();
}

function rawTags(props) {
  const raw = props?.datasource?.raw;
  return raw && typeof raw === 'object' ? raw : {};
}

function classify(props) {
  const categories = Array.isArray(props.categories) ? props.categories : [];
  const raw = rawTags(props);
  if (raw.shop === 'car_parts') return 'PARTS_SHOP';
  if (categories.some(c => c === 'service.vehicle.charging_station' || c.startsWith('service.vehicle.charging_station.'))) return 'CHARGING_STATION';
  if (categories.some(c => c === 'service.vehicle.car_wash' || c.startsWith('service.vehicle.car_wash.'))) return 'CAR_WASH';
  if (categories.some(c => c === 'service.vehicle.fuel' || c.startsWith('service.vehicle.fuel.'))) return 'GAS_STATION';
  if (categories.some(c => c === 'service.vehicle.repair' || c.startsWith('service.vehicle.repair.'))) return 'SERVICE';
  // commercial.vehicle includes car dealers, motorcycle shops, etc; don't mislabel.
  return null;
}

function placeAddress(props) {
  const street = [props.street, props.housenumber].filter(hasText).join(' ');
  const short = [street, props.city || props.county || props.state].filter(hasText).join(', ');
  return short || (hasText(props.formatted) ? props.formatted : '') || '';
}

export function normalizeGeoapifyPlaces(features, { lat, lon, radius_km, category, q }) {
  const needle = hasText(q) ? q.trim().toLocaleLowerCase('uk-UA') : '';
  const results = new Map();
  for (const feature of Array.isArray(features) ? features : []) {
    const props = feature?.properties ?? {};
    const resultCategory = classify(props);
    if (!resultCategory || (category && category !== resultCategory)) continue;
    const coordinates = feature?.geometry?.coordinates;
    // GeoJSON uses [longitude, latitude]. Prefer geometry over properties.
    const placeLon = Array.isArray(coordinates) ? coordinates[0] : props.lon;
    const placeLat = Array.isArray(coordinates) ? coordinates[1] : props.lat;
    if (!Number.isFinite(placeLat) || !Number.isFinite(placeLon)) continue;
    const distance = haversineKm(lat, lon, placeLat, placeLon);
    if (distance > radius_km + 0.00001) continue;
    const raw = rawTags(props);
    const name = [props.name, raw['name:uk'], raw.name].find(hasText) || 'Без назви';
    if (needle && !name.toLocaleLowerCase('uk-UA').includes(needle)) continue;
    const osmType = raw.osm_type ?? props.datasource?.raw?.osm_type;
    const osmId = raw.osm_id ?? props.datasource?.raw?.osm_id;
    const id = (hasText(osmType) && osmId != null)
      ? `${osmType}/${osmId}`
      : props.place_id;
    if (!hasText(id)) continue;
    const phone = [props.contact?.phone, props.phone, raw['contact:phone'], raw.phone].find(hasText)?.trim() ?? null;
    results.set(id, {
      id,
      name,
      category: resultCategory,
      address: placeAddress(props),
      latitude: placeLat,
      longitude: placeLon,
      distance_km: round(distance),
      phone,
      rating: null,
    });
  }
  return [...results.values()].sort((a, b) => a.distance_km - b.distance_km || a.id.localeCompare(b.id));
}
