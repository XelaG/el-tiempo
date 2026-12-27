import type { Place } from '../types';
import { formatCoords } from './format';

/** Etiqueta completa del lugar: "Madrid, Comunidad de Madrid, España". */
export function placeLabel(place: Place): string {
  const parts = [place.name];
  if (place.admin1 && place.admin1 !== place.name) parts.push(place.admin1);
  if (place.country && place.country !== place.name) parts.push(place.country);
  return parts.join(', ');
}

/** Nombre corto para chips y títulos: "Madrid" a partir de "Madrid, Comunidad de Madrid, España". */
export function shortPlaceName(place: Place): string {
  return place.name.split(',')[0]?.trim() || place.name;
}

/** Línea secundaria para resultados de búsqueda: "Comunidad de Madrid · España". */
export function placeSubtitle(place: Place): string {
  const parts = [place.admin1, place.country].filter(
    (part): part is string => Boolean(part) && part !== place.name,
  );
  return parts.join(' · ');
}

/** Normaliza coordenadas: latitud en [-90, 90] y longitud en [-180, 180). */
export function normalizeCoords(latitude: number, longitude: number): { latitude: number; longitude: number } {
  const lat = Math.min(90, Math.max(-90, latitude));
  const lon = ((((longitude + 180) % 360) + 360) % 360) - 180;
  return { latitude: Number(lat.toFixed(5)), longitude: Number(lon.toFixed(5)) };
}

/** Dos lugares se consideran el mismo si están a menos de ~1 km. */
export function samePlace(a: Place, b: Place): boolean {
  return Math.abs(a.latitude - b.latitude) < 0.01 && Math.abs(a.longitude - b.longitude) < 0.01;
}

/** Crea un lugar con solo los campos válidos (útil al leer datos externos). */
export function toPlace(input: Place): Place {
  const clean = (value: unknown): string | undefined => {
    if (typeof value !== 'string') return undefined;
    return value.trim() || undefined;
  };
  return {
    name: clean(input.name) ?? formatCoords(input.latitude, input.longitude),
    admin1: clean(input.admin1),
    country: clean(input.country),
    countryCode: clean(input.countryCode)?.toUpperCase(),
    latitude: input.latitude,
    longitude: input.longitude,
  };
}

export const DEFAULT_PLACE: Place = {
  name: 'Madrid',
  admin1: 'Comunidad de Madrid',
  country: 'España',
  countryCode: 'ES',
  latitude: 40.4168,
  longitude: -3.7038,
};
