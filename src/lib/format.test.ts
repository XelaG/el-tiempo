import { describe, expect, it } from 'vitest';
import {
  convertTemp,
  formatCoord,
  formatCoords,
  formatDayLabel,
  formatDayMonth,
  formatHour,
  formatTemp,
  plural,
  roundTemp,
  uvLevel,
  windDirection,
} from './format';

describe('temperaturas', () => {
  it('convierte entre Celsius y Fahrenheit', () => {
    expect(convertTemp(0, 'c')).toBe(0);
    expect(convertTemp(0, 'f')).toBe(32);
    expect(convertTemp(100, 'f')).toBe(212);
    expect(convertTemp(-40, 'f')).toBe(-40);
  });

  it('redondea y evita mostrar "-0"', () => {
    expect(roundTemp(12.6, 'c')).toBe(13);
    expect(roundTemp(-0.4, 'c')).toBe(0);
    expect(Object.is(roundTemp(-0.4, 'c'), -0)).toBe(false);
    expect(roundTemp(-17.78, 'f')).toBe(0);
    expect(formatTemp(-0.4, 'f')).toBe('31°');
  });

  it('formatea con símbolo de grado', () => {
    expect(formatTemp(13.2, 'c')).toBe('13°');
    expect(formatTemp(0, 'f')).toBe('32°');
    expect(formatTemp(20, 'f')).toBe('68°');
  });
});

describe('fechas y horas', () => {
  it('extrae HH:MM de una fecha ISO local', () => {
    expect(formatHour('2026-12-27T17:00')).toBe('17:00');
    expect(formatHour('2026-12-27T08:05')).toBe('08:05');
    expect(formatHour('sin-hora')).toBe('—');
  });

  it('etiqueta hoy, mañana y el resto de días por su día de la semana', () => {
    expect(formatDayLabel('2026-12-27', 0)).toBe('Hoy');
    expect(formatDayLabel('2026-12-28', 1)).toBe('Mañana');
    // 2026-12-29 es martes.
    expect(formatDayLabel('2026-12-29', 2)).toBe('Mar');
    // 2027-01-02 es sábado.
    expect(formatDayLabel('2027-01-02', 6)).toBe('Sáb');
  });

  it('formatea día y mes abreviado', () => {
    expect(formatDayMonth('2026-12-27')).toBe('27 dic');
    expect(formatDayMonth('2027-01-02')).toBe('2 ene');
    expect(formatDayMonth('mal')).toBe('mal');
  });
});

describe('viento y coordenadas', () => {
  it('convierte grados en punto cardinal', () => {
    expect(windDirection(0)).toBe('N');
    expect(windDirection(45)).toBe('NE');
    expect(windDirection(90)).toBe('E');
    expect(windDirection(180)).toBe('S');
    expect(windDirection(225)).toBe('SO');
    expect(windDirection(270)).toBe('O');
    expect(windDirection(315)).toBe('NO');
    expect(windDirection(360)).toBe('N');
    expect(windDirection(-45)).toBe('NO');
    expect(windDirection(370)).toBe('N');
  });

  it('formatea coordenadas con hemisferio', () => {
    expect(formatCoord(40.4168, 'lat')).toBe('40.42° N');
    expect(formatCoord(-33.4489, 'lat')).toBe('33.45° S');
    expect(formatCoord(-3.7038, 'lon')).toBe('3.70° O');
    expect(formatCoord(139.6917, 'lon')).toBe('139.69° E');
    expect(formatCoords(40.4168, -3.7038)).toBe('40.42° N, 3.70° O');
  });
});

describe('índice UV y plurales', () => {
  it('clasifica el índice UV', () => {
    expect(uvLevel(null)).toBe('Sin datos');
    expect(uvLevel(0)).toBe('Bajo');
    expect(uvLevel(2.9)).toBe('Bajo');
    expect(uvLevel(3)).toBe('Moderado');
    expect(uvLevel(5.9)).toBe('Moderado');
    expect(uvLevel(6)).toBe('Alto');
    expect(uvLevel(8)).toBe('Muy alto');
    expect(uvLevel(11)).toBe('Extremo');
  });

  it('elige singular o plural según la cantidad', () => {
    expect(plural(1, 'lluvia', 'lluvias')).toBe('lluvia');
    expect(plural(0, 'lluvia', 'lluvias')).toBe('lluvias');
    expect(plural(3, 'lluvia', 'lluvias')).toBe('lluvias');
  });
});
