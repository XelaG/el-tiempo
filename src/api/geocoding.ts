import type { Place } from '../types';

const GEOCODING_URL = 'https://geocoding-api.open-meteo.com/v1/search';
const REVERSE_URL = 'https://nominatim.openstreetmap.org/reverse';

interface RawGeoResult {
  name?: string;
  admin1?: string;
  country?: string;
  country_code?: string;
  latitude?: number;
  longitude?: number;
}

/** Busca lugares por nombre usando la geocodificación de Open-Meteo. */
export async function searchPlaces(query: string, signal?: AbortSignal): Promise<Place[]> {
  const name = query.trim();
  if (name.length < 2) return [];

  const params = new URLSearchParams({
    name,
    count: '6',
    language: 'es',
    format: 'json',
  });

  const response = await fetch(`${GEOCODING_URL}?${params.toString()}`, { signal });
  if (!response.ok) {
    throw new Error(`El buscador de lugares respondió con un error (${response.status}).`);
  }

  const data = (await response.json()) as { results?: RawGeoResult[] };
  return (data.results ?? [])
    .filter(
      (item): item is Required<Pick<RawGeoResult, 'name' | 'latitude' | 'longitude'>> & RawGeoResult =>
        typeof item.name === 'string' &&
        typeof item.latitude === 'number' &&
        typeof item.longitude === 'number',
    )
    .map((item) => ({
      name: item.name,
      admin1: item.admin1,
      country: item.country,
      countryCode: item.country_code?.toUpperCase(),
      latitude: item.latitude,
      longitude: item.longitude,
    }));
}

interface RawReverseResponse {
  error?: string;
  name?: string;
  address?: Record<string, string | undefined>;
}

/**
 * Obtiene un nombre legible para unas coordenadas (Nominatim / OpenStreetMap).
 * Devuelve null si no se puede determinar (el llamador usará las coordenadas).
 */
export async function reverseGeocode(
  latitude: number,
  longitude: number,
  signal?: AbortSignal,
): Promise<Partial<Place> | null> {
  const params = new URLSearchParams({
    format: 'jsonv2',
    lat: latitude.toFixed(5),
    lon: longitude.toFixed(5),
    zoom: '10',
    addressdetails: '1',
    'accept-language': 'es',
  });

  try {
    const response = await fetch(`${REVERSE_URL}?${params.toString()}`, {
      signal,
      headers: { Accept: 'application/json' },
    });
    if (!response.ok) return null;

    const data = (await response.json()) as RawReverseResponse;
    if (!data || data.error) return null;

    const address = data.address ?? {};
    const name =
      address.city ||
      address.town ||
      address.village ||
      address.municipality ||
      address.hamlet ||
      address.county ||
      address.state ||
      data.name;
    if (!name) return null;

    return {
      name,
      admin1: address.state || address.region || address.county || undefined,
      country: address.country || undefined,
      countryCode: address.country_code?.toUpperCase() || undefined,
    };
  } catch {
    // Fallo de red o petición cancelada: se usa el nombre por coordenadas.
    return null;
  }
}
