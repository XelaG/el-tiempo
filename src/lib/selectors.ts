import type { DailyPoint, Forecast, HourlyPoint } from '../types';

/** Devuelve las próximas `count` horas empezando por la hora actual. */
export function getUpcomingHours(forecast: Forecast, count = 24): HourlyPoint[] {
  const { hourly, current } = forecast;
  if (hourly.length === 0) return [];
  const currentHour = current.time.slice(0, 13);
  let start = hourly.findIndex((hour) => hour.time.slice(0, 13) >= currentHour);
  if (start === -1) start = Math.max(0, hourly.length - count);
  return hourly.slice(start, start + count);
}

/** Convierte "2026-12-27T08:36" en minutos desde medianoche (hora local del lugar). */
export function minutesFromLocalIso(iso: string): number | null {
  const match = /T(\d{2}):(\d{2})/.exec(iso);
  if (!match) return null;
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (!Number.isFinite(hours) || !Number.isFinite(minutes)) return null;
  return hours * 60 + minutes;
}

export interface SunInfo {
  sunrise: string;
  sunset: string;
  /** 0 = amanecer, 1 = atardecer. */
  progress: number;
  isDay: boolean;
}

/** Calcula la posición del sol dentro del día de hoy (hora local del lugar). */
export function getSunInfo(forecast: Forecast): SunInfo | null {
  const today = forecast.daily[0];
  if (!today) return null;
  const rise = minutesFromLocalIso(today.sunrise);
  const set = minutesFromLocalIso(today.sunset);
  const now = minutesFromLocalIso(forecast.current.time);
  if (rise === null || set === null || now === null || set <= rise) return null;
  return {
    sunrise: excerptTime(today.sunrise),
    sunset: excerptTime(today.sunset),
    progress: Math.min(1, Math.max(0, (now - rise) / (set - rise))),
    isDay: now >= rise && now <= set,
  };
}

function excerptTime(iso: string): string {
  const match = /T(\d{2}:\d{2})/.exec(iso);
  return match?.[1] ?? '—';
}

/** Posición (en %) de la barra de temperatura de cada día dentro de la semana. */
export function getDailyRanges(days: DailyPoint[]): Array<{ left: number; width: number }> {
  if (days.length === 0) return [];
  const min = Math.min(...days.map((day) => day.tempMin));
  const max = Math.max(...days.map((day) => day.tempMax));
  const span = Math.max(max - min, 1);
  return days.map((day) => {
    const width = Math.min(100, Math.max(((day.tempMax - day.tempMin) / span) * 100, 8));
    const left = Math.min(((day.tempMin - min) / span) * 100, 100 - width);
    return { left: Math.max(0, left), width };
  });
}

/** Hay más de un lugar en la lista con esas coordenadas. */
export function includesPlace(places: readonly { latitude: number; longitude: number }[], target: { latitude: number; longitude: number }): boolean {
  return places.some(
    (place) => Math.abs(place.latitude - target.latitude) < 0.01 && Math.abs(place.longitude - target.longitude) < 0.01,
  );
}
