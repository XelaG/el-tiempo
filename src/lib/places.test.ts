import { describe, expect, it } from 'vitest';
import type { Place } from '../types';
import {
  DEFAULT_PLACE,
  normalizeCoords,
  placeLabel,
  placeSubtitle,
  samePlace,
  shortPlaceName,
  toPlace,
} from './places';

const madrid: Place = {
  name: 'Madrid',
  admin1: 'Comunidad de Madrid',
  country: 'España',
  countryCode: 'es',
  latitude: 40.4168,
  longitude: -3.7038,
};

describe('etiquetas de lugar', () => {
  it('construye la etiqueta completa sin duplicar el nombre', () => {
    expect(placeLabel(madrid)).toBe('Madrid, Comunidad de Madrid, España');
    expect(placeLabel({ name: 'Madrid', admin1: 'Madrid', country: 'España', latitude: 0, longitude: 0 })).toBe(
      'Madrid, España',
    );
    expect(placeLabel({ name: 'Lima', country: 'Perú', latitude: 0, longitude: 0 })).toBe('Lima, Perú');
    expect(placeLabel({ name: 'Isla', latitude: 0, longitude: 0 })).toBe('Isla');
  });

  it('extrae el nombre corto para chips y títulos', () => {
    expect(shortPlaceName(madrid)).toBe('Madrid');
    expect(shortPlaceName({ name: 'Springfield, Illinois, Estados Unidos', latitude: 0, longitude: 0 })).toBe(
      'Springfield',
    );
  });

  it('prepara el subtítulo de los resultados de búsqueda', () => {
    expect(placeSubtitle(madrid)).toBe('Comunidad de Madrid · España');
    expect(placeSubtitle({ name: 'Madrid', admin1: 'Madrid', country: 'España', latitude: 0, longitude: 0 })).toBe(
      'España',
    );
    expect(placeSubtitle({ name: 'Lima', latitude: 0, longitude: 0 })).toBe('');
  });
});

describe('normalizeCoords', () => {
  it('limita la latitud a [-90, 90]', () => {
    expect(normalizeCoords(91.123456, 0).latitude).toBe(90);
    expect(normalizeCoords(-95, 0).latitude).toBe(-90);
  });

  it('envuelve la longitud en [-180, 180)', () => {
    expect(normalizeCoords(0, 190).longitude).toBe(-170);
    expect(normalizeCoords(0, -190).longitude).toBe(170);
    expect(normalizeCoords(0, 180).longitude).toBe(-180);
    expect(normalizeCoords(0, 540).longitude).toBe(-180);
  });

  it('redondea a 5 decimales', () => {
    expect(normalizeCoords(40.416775123, -3.703790123)).toEqual({ latitude: 40.41678, longitude: -3.70379 });
  });
});

describe('samePlace', () => {
  it('considera el mismo lugar si está a menos de ~1 km', () => {
    expect(samePlace(madrid, { ...madrid, latitude: 40.42, longitude: -3.7 })).toBe(true);
    expect(samePlace(madrid, { ...madrid, latitude: 40.5, longitude: -3.7038 })).toBe(false);
  });
});

describe('toPlace', () => {
  it('limpia campos vacíos y normaliza el código de país', () => {
    expect(toPlace({ ...madrid, admin1: '', country: '  ', countryCode: 'es' })).toEqual({
      name: 'Madrid',
      admin1: undefined,
      country: undefined,
      countryCode: 'ES',
      latitude: 40.4168,
      longitude: -3.7038,
    });
  });

  it('usa las coordenadas como nombre si no hay nombre', () => {
    expect(toPlace({ name: '   ', latitude: 40.4168, longitude: -3.7038 }).name).toBe('40.42° N, 3.70° O');
  });
});

describe('DEFAULT_PLACE', () => {
  it('es Madrid (España)', () => {
    expect(DEFAULT_PLACE.name).toBe('Madrid');
    expect(DEFAULT_PLACE.countryCode).toBe('ES');
    expect(DEFAULT_PLACE.latitude).toBeCloseTo(40.4168, 3);
    expect(DEFAULT_PLACE.longitude).toBeCloseTo(-3.7038, 3);
  });
});
