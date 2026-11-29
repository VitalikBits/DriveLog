import { placesQuerySchema } from '../validators/places.schema.js';
import { fetchPlaces, PlacesProviderError } from '../services/places.service.js';

export async function listPlaces(req, res, next) {
  const parsed = placesQuerySchema.safeParse(req.query);
  if (!parsed.success) return res.status(400).json({
    error: { code: 'BAD_REQUEST', message: 'Invalid places search parameters' },
  });
  try {
    return res.json(await fetchPlaces(parsed.data));
  } catch (error) {
    if (error instanceof PlacesProviderError) return res.status(502).json({
      error: { code: 'MAP_PROVIDER_ERROR', message: 'Maps provider is temporarily unavailable' },
    });
    return next(error);
  }
}
