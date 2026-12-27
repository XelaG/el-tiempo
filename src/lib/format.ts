import type { TempUnit } from '../types';

export function convertTemp(celsius: number, unit: TempUnit): number {
  return unit === 'f' ? (celsius * 9) / 5 + 32 : celsius;
}

/** Redondea una temperatura y evita mostrar "-0". */
export function roundTemp(celsius: number, unit: TempUnit): number {
  const value = Math.round(convertTemp(celsius, unit));
  return value === 0 ? 0 : value;
}

/** Devuelve la temperatura con símbolo de grado, p. ej. "13°". */
export function formatTemp(celsius: number, unit: TempUnit): string {
  return `${roundTemp(celsius, unit)}°`;
}

/** Extrae "HH:MM" de una fecha ISO local de Open-Meteo ("2026-12-27T17:00"). */
export function formatHour(iso: string): string {
  const match = /T(\d{2}):(\d{2})/.exec(iso);
  return match ? `${match[1]}:${match[2]}` : '—';
}

export function formatDayLabel(date: string, index: number): string {
  if (index === 0) return 'Hoy';
  if (index === 1) return 'Mañana';
  const [year, month, day] = date.split('-').map(Number);
  if (!year || !month || !day) return date;
  const weekday = new Date(year, month - 1, day).getDay();
  return ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'][weekday] ?? date;
}

export function formatDayMonth(date: string): string {
  const [, month, day] = date.split('-').map(Number);
  if (!month || !day) return date;
  const months = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
  return `${day} ${months[month - 1] ?? ''}`.trim();
}

const CARDINALS = ['N', 'NE', 'E', 'SE', 'S', 'SO', 'O', 'NO'];

/** Convierte grados meteorológicos (0 = Norte, 90 = Este) en punto cardinal. */
export function windDirection(degrees: number): string {
  const normalized = ((degrees % 360) + 360) % 360;
  return CARDINALS[Math.round(normalized / 45) % 8] ?? 'N';
}

export function formatCoord(value: number, axis: 'lat' | 'lon'): string {
  const absolute = Math.abs(value).toFixed(2);
  if (axis === 'lat') return `${absolute}° ${value >= 0 ? 'N' : 'S'}`;
  return `${absolute}° ${value >= 0 ? 'E' : 'O'}`;
}

export function formatCoords(latitude: number, longitude: number): string {
  return `${formatCoord(latitude, 'lat')}, ${formatCoord(longitude, 'lon')}`;
}

export function uvLevel(value: number | null): string {
  if (value === null) return 'Sin datos';
  if (value < 3) return 'Bajo';
  if (value < 6) return 'Moderado';
  if (value < 8) return 'Alto';
  if (value < 11) return 'Muy alto';
  return 'Extremo';
}

/** "lluvia" o "lluvias" según la cantidad, para textos accesibles. */
export function plural(count: number, singular: string, pluralForm: string): string {
  return count === 1 ? singular : pluralForm;
}
