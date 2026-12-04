import { describe, test, expect, jest } from '@jest/globals';
import { placesQuerySchema } from '../src/validators/places.schema.js';
import { buildGeoapifyUrl, haversineKm, normalizeGeoapifyPlaces } from '../src/utils/places.js';
import { fetchPlaces, PlacesProviderError } from '../src/services/places.service.js';

const query = { lat: 49.84, lon: 24.03, radius_km: 3 };
const feature = (id, coordinates, categories, other = {}) => ({
  type: 'Feature',
  geometry: { type: 'Point', coordinates },
  properties: { place_id: id, name: id, categories, ...other },
});
const features = [
  feature('repair-a', [24.031, 49.841], ['service.vehicle.repair.car'], { name: 'СТО А', contact: { phone: '+38011111111' } }),
  feature('fuel-b', [24.035, 49.842], ['service.vehicle.fuel'], { name: 'OKKO' }),
  feature('wash-c', [24.032, 49.843], ['service.vehicle.car_wash'], { name: 'Мийка' }),
  feature('parts-d', [24.036, 49.844], ['commercial.vehicle'], { name: 'Запчастини', datasource: { raw: { shop: 'car_parts' } } }),
  feature('charger-x', [24.032, 49.845], ['service.vehicle.charging_station'], { name: 'EV зарядка' }),
  feature('dealer-e', [24.03, 49.843], ['commercial.vehicle'], { name: 'Автосалон' }),
  feature('far-f', [24.03, 50.4], ['service.vehicle.repair'], { name: 'Далеко' }),
];
const goodResponse = () => ({ ok: true, json: async () => ({ type: 'FeatureCollection', features }) });

describe('Geoapify T-6.5/T-6.6 without API Contract changes', () => {
  test('validates query parameters', () => {
    expect(placesQuerySchema.parse({lat:'49.84',lon:'24.03'}).radius_km).toBe(10);
    expect(placesQuerySchema.safeParse({lat:'120',lon:'24.03'}).success).toBe(false);
    expect(placesQuerySchema.safeParse({lat:'49',lon:'24',category:'CAFE'}).success).toBe(false);
    expect(placesQuerySchema.safeParse({lat:'49',lon:'24',category:'CHARGING_STATION'}).success).toBe(true);
  });
  test('builds valid geo query with longitude before latitude', () => {
    const url = new URL(buildGeoapifyUrl({...query,category:'SERVICE'}, 'fake-api-key', 20));
    expect(url.origin).toBe('https://api.geoapify.com');
    expect(url.searchParams.get('categories')).toBe('service.vehicle.repair');
    expect(url.searchParams.get('filter')).toBe('circle:24.03,49.84,3000');
    expect(url.searchParams.get('bias')).toBe('proximity:24.03,49.84');
    expect(url.searchParams.get('apiKey')).toBe('fake-api-key');
  });
  test('maps real categories and does not mislabel a car dealer as parts shop', () => {
    const data = normalizeGeoapifyPlaces(features,query);
    expect(data.map(x => x.category).sort()).toEqual(['CAR_WASH','CHARGING_STATION','GAS_STATION','PARTS_SHOP','SERVICE']);
    expect(data.find(x=>x.category==='SERVICE').phone).toBe('+38011111111');
    expect(data.every(x => x.rating === null && !('opening_hours' in x))).toBe(true);
    expect(data.every(x => Object.keys(x).sort().join(',') === 'address,category,distance_km,id,latitude,longitude,name,phone,rating')).toBe(true);
  });
  test('sorts by distance and filters by category / name', () => {
    const data = normalizeGeoapifyPlaces(features,query);
    expect(data.every((x,i)=>i===0 || data[i-1].distance_km <= x.distance_km)).toBe(true);
    expect(normalizeGeoapifyPlaces(features,{...query,category:'SERVICE',q:'СТО'}).map(x=>x.name)).toEqual(['СТО А']);
    expect(normalizeGeoapifyPlaces(features,{...query,category:'PARTS_SHOP'}).map(x=>x.name)).toEqual(['Запчастини']);
    expect(normalizeGeoapifyPlaces(features,{...query,category:'CHARGING_STATION'}).map(x=>x.name)).toEqual(['EV зарядка']);
  });
  test('handles missing address and phone as empty string and null', () => {
    const row=normalizeGeoapifyPlaces(features,{...query,category:'GAS_STATION'})[0];
    expect(row.address).toBe('');
    expect(row.phone).toBeNull();
  });
  test('returns 0 km for identical locations', () => {
    expect(haversineKm(49.84,24.03,49.84,24.03)).toBe(0);
  });
  test('fetches Geoapify, caches result and hides API key from output', async () => {
    const fake=jest.fn().mockResolvedValue(goodResponse());
    const result=await fetchPlaces({...query,category:'SERVICE',q:'СТО'},{fetchImpl:fake,apiKey:'fake-secret-key',now:1});
    const again=await fetchPlaces({...query,category:'SERVICE',q:'СТО'},{fetchImpl:fake,apiKey:'fake-secret-key',now:2});
    expect(fake).toHaveBeenCalledTimes(1);
    expect(fake.mock.calls[0][1].method).toBe('GET');
    expect(result).toEqual(again);
    expect(JSON.stringify(result)).not.toContain('fake-secret-key');
  });
  test('no category fetches each category separately, not one capped mixed list', async () => {
    const fetchMock = jest.fn(async input => {
      const c = new URL(input).searchParams.get('categories');
      return { ok:true, json:async()=>({ type:'FeatureCollection', features: c==='service.vehicle.charging_station' ? [features[4]] : [] }) };
    });
    const all = await fetchPlaces({...query}, { fetchImpl:fetchMock, apiKey:'test-key', now:37 });
    expect(fetchMock).toHaveBeenCalledTimes(5);
    expect(fetchMock.mock.calls.some(([url]) => new URL(url).searchParams.get('categories')==='service.vehicle.charging_station')).toBe(true);
    expect(all.map(p=>p.category)).toEqual(['CHARGING_STATION']);
  });
  test('fails without key, does not return false empty result', async () => {
    await expect(fetchPlaces({...query,q:'missing'}, {apiKey:''})).rejects.toBeInstanceOf(PlacesProviderError);
  });
  test('handles upstream HTTP errors as provider errors', async () => {
    const fake=jest.fn().mockResolvedValue({ok:false,status:401});
    await expect(fetchPlaces({...query,q:'badkey'}, {apiKey:'bad-key',fetchImpl:fake,now:3})).rejects.toBeInstanceOf(PlacesProviderError);
  });
  test('handles invalid JSON structure as provider error', async () => {
    const fake=jest.fn().mockResolvedValue({ok:true,json:async()=>({error:'unknown'})});
    await expect(fetchPlaces({...query,q:'broken-json'}, {apiKey:'fake-key',fetchImpl:fake,now:4})).rejects.toBeInstanceOf(PlacesProviderError);
  });
  test('empty provider features is a valid empty search', async () => {
    const fake=jest.fn().mockResolvedValue({ok:true,json:async()=>({type:'FeatureCollection',features:[]})});
    await expect(fetchPlaces({...query,q:'empty'}, {apiKey:'fake-key',fetchImpl:fake,now:5})).resolves.toEqual([]);
  });
});
