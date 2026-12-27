import type { Place, TempUnit } from '../types';
import { toPlace } from './places';

const PREFIX = 'eltiempo:';
const KEY_UNIT = `${PREFIX}unit`;
const KEY_LAST = `${PREFIX}last-place`;
const KEY_FAVORITES = `${PREFIX}favorites`;

function read(key: string): unknown {
  try {
    const raw = localStorage.getItem(key);
    return raw === null ? null : (JSON.parse(raw) as unknown);
  } catch {
    return null;
  }
}

function write(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Almacenamiento no disponible (modo privado, cuota llena...): se ignora.
  }
}

function isPlaceLike(value: unknown): value is Place {
  if (typeof value !== 'object' || value === null) return false;
  const place = value as Record<string, unknown>;
  return (
    typeof place.name === 'string' &&
    typeof place.latitude === 'number' &&
    Number.isFinite(place.latitude) &&
    Math.abs(place.latitude) <= 90 &&
    typeof place.longitude === 'number' &&
    Number.isFinite(place.longitude) &&
    Math.abs(place.longitude) <= 180
  );
}

export function loadUnit(): TempUnit {
  return read(KEY_UNIT) === 'f' ? 'f' : 'c';
}

export function saveUnit(unit: TempUnit): void {
  write(KEY_UNIT, unit);
}

export function loadLastPlace(): Place | null {
  const value = read(KEY_LAST);
  return isPlaceLike(value) ? toPlace(value) : null;
}

export function saveLastPlace(place: Place): void {
  write(KEY_LAST, place);
}

export function loadFavorites(): Place[] {
  const value = read(KEY_FAVORITES);
  if (!Array.isArray(value)) return [];
  return value.filter(isPlaceLike).map(toPlace).slice(0, 12);
}

export function saveFavorites(places: Place[]): void {
  write(KEY_FAVORITES, places.slice(0, 12));
}
