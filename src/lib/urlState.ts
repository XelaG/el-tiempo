import type { Place } from '../types';
import { formatCoords } from './format';
import { placeLabel } from './places';

/** Lee lat/lon/lugar de la URL. Devuelve null si no hay coordenadas válidas. */
export function readPlaceFromUrl(search: string): Place | null {
  const params = new URLSearchParams(search);
  const latRaw = params.get('lat');
  const lonRaw = params.get('lon');
  if (latRaw === null || lonRaw === null) return null;
  const latitude = Number(latRaw);
  const longitude = Number(lonRaw);
  if (
    !Number.isFinite(latitude) ||
    !Number.isFinite(longitude) ||
    Math.abs(latitude) > 90 ||
    Math.abs(longitude) > 180
  ) {
    return null;
  }
  const label = params.get('lugar')?.trim();
  return {
    name: label || formatCoords(latitude, longitude),
    latitude,
    longitude,
  };
}

export function placeToQuery(place: Place): string {
  const params = new URLSearchParams();
  params.set('lat', place.latitude.toFixed(4));
  params.set('lon', place.longitude.toFixed(4));
  params.set('lugar', placeLabel(place));
  return `?${params.toString()}`;
}

/** Refleja la ubicación en la URL para poder compartir el enlace. */
export function writePlaceToUrl(place: Place): void {
  try {
    const { pathname, hash } = window.location;
    window.history.replaceState(null, '', `${pathname}${placeToQuery(place)}${hash}`);
  } catch {
    // history API no disponible: se ignora.
  }
}
