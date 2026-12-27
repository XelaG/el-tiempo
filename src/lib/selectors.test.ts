import { describe, expect, it } from 'vitest';
import type { DailyPoint, Forecast, HourlyPoint } from '../types';
import { getDailyRanges, getSunInfo, getUpcomingHours, includesPlace, minutesFromLocalIso } from './selectors';

function hour(time: string, temperature: number): HourlyPoint {
  return { time, temperature, precipitationProbability: null, weatherCode: 0, isDay: true };
}

function day(date: string, tempMin: number, tempMax: number, sunrise = '08:30', sunset = '17:50'): DailyPoint {
  return {
    date,
    weatherCode: 0,
    tempMax,
    tempMin,
    sunrise: `${date}T${sunrise}`,
    sunset: `${date}T${sunset}`,
    precipitationProbabilityMax: null,
    uvIndexMax: null,
  };
}

function forecast(overrides: Partial<Forecast> = {}): Forecast {
  return {
    timezone: 'Europe/Madrid',
    utcOffsetSeconds: 3600,
    current: {
      time: '2026-12-27T10:20',
      temperature: 12,
      apparentTemperature: 11,
      humidity: 60,
      isDay: true,
      precipitation: 0,
      weatherCode: 1,
      cloudCover: 30,
      windSpeed: 8,
      windDirection: 45,
    },
    hourly: [],
    daily: [],
    ...overrides,
  };
}

describe('getUpcomingHours', () => {
  const hours = [
    hour('2026-12-27T08:00', 8),
    hour('2026-12-27T09:00', 9),
    hour('2026-12-27T10:00', 10),
    hour('2026-12-27T11:00', 11),
    hour('2026-12-27T12:00', 12),
  ];

  it('empieza por la hora en curso del lugar', () => {
    const result = getUpcomingHours(forecast({ hourly: hours }), 3);
    expect(result.map((h) => h.time)).toEqual(['2026-12-27T10:00', '2026-12-27T11:00', '2026-12-27T12:00']);
  });

  it('toma las últimas horas disponibles si la hora actual es posterior a todas', () => {
    const later = forecast({ hourly: hours, current: { ...forecast().current, time: '2026-12-27T13:00' } });
    const result = getUpcomingHours(later, 2);
    expect(result.map((h) => h.time)).toEqual(['2026-12-27T11:00', '2026-12-27T12:00']);
  });

  it('funciona con el cambio de día', () => {
    const crossDay = [hour('2026-12-27T23:00', 5), hour('2026-12-28T00:00', 4), hour('2026-12-28T01:00', 4)];
    const result = getUpcomingHours(
      forecast({ current: { ...forecast().current, time: '2026-12-27T23:40' }, hourly: crossDay }),
      2,
    );
    expect(result.map((h) => h.time)).toEqual(['2026-12-27T23:00', '2026-12-28T00:00']);
  });

  it('devuelve una lista vacía sin datos horarios', () => {
    expect(getUpcomingHours(forecast({ hourly: [] }))).toEqual([]);
  });
});

describe('minutesFromLocalIso', () => {
  it('convierte la hora local a minutos desde medianoche', () => {
    expect(minutesFromLocalIso('2026-12-27T08:30')).toBe(510);
    expect(minutesFromLocalIso('2026-12-27T00:00')).toBe(0);
    expect(minutesFromLocalIso('2026-12-27T23:59')).toBe(1439);
  });

  it('devuelve null si no hay hora', () => {
    expect(minutesFromLocalIso('2026-12-27')).toBeNull();
    expect(minutesFromLocalIso('')).toBeNull();
  });
});

describe('getSunInfo', () => {
  it('calcula el progreso del día entre amanecer y atardecer', () => {
    const base = forecast({ daily: [day('2026-12-27', 2, 13, '08:00', '18:00')] });
    const noon = getSunInfo({ ...base, current: { ...base.current, time: '2026-12-27T13:00' } });
    expect(noon).toEqual({ sunrise: '08:00', sunset: '18:00', progress: 0.5, isDay: true });
  });

  it('marca noche antes del amanecer y después del atardecer', () => {
    const base = forecast({ daily: [day('2026-12-27', 2, 13, '08:00', '18:00')] });
    expect(getSunInfo({ ...base, current: { ...base.current, time: '2026-12-27T06:00' } })).toMatchObject({
      progress: 0,
      isDay: false,
    });
    expect(getSunInfo({ ...base, current: { ...base.current, time: '2026-12-27T22:00' } })).toMatchObject({
      progress: 1,
      isDay: false,
    });
  });

  it('devuelve null sin datos diarios o con horas incoherentes', () => {
    expect(getSunInfo(forecast())).toBeNull();
    expect(getSunInfo(forecast({ daily: [day('2026-12-27', 2, 13, '18:00', '08:00')] }))).toBeNull();
  });
});

describe('getDailyRanges', () => {
  it('coloca cada rango dentro del mínimo y máximo de la semana', () => {
    const days = [day('2026-12-27', 0, 10), day('2026-12-28', 5, 15), day('2026-12-29', 10, 20)];
    const ranges = getDailyRanges(days);
    expect(ranges[0]).toEqual({ left: 0, width: 50 });
    expect(ranges[1]).toEqual({ left: 25, width: 50 });
    expect(ranges[2]).toEqual({ left: 50, width: 50 });
  });

  it('da un ancho mínimo legible a días con poca oscilación', () => {
    const days = [day('2026-12-27', 10, 10), day('2026-12-28', 10, 20)];
    const [first] = getDailyRanges(days);
    expect(first?.width).toBe(8);
    expect(first?.left).toBe(0);
  });

  it('mantiene los rangos dentro de la barra', () => {
    for (const range of getDailyRanges([day('a', -5, 20), day('b', 0, 1), day('c', 20, 20.5)])) {
      expect(range.left).toBeGreaterThanOrEqual(0);
      expect(range.left + range.width).toBeLessThanOrEqual(100.001);
    }
  });

  it('devuelve una lista vacía sin días', () => {
    expect(getDailyRanges([])).toEqual([]);
  });
});

describe('includesPlace', () => {
  it('detecta lugares a menos de ~1 km', () => {
    const places = [{ latitude: 40.4168, longitude: -3.7038 }];
    expect(includesPlace(places, { latitude: 40.419, longitude: -3.7 })).toBe(true);
    expect(includesPlace(places, { latitude: 39.4739, longitude: -0.3797 })).toBe(false);
    expect(includesPlace([], { latitude: 40.4168, longitude: -3.7038 })).toBe(false);
  });
});
