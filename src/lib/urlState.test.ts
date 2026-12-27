import { describe, expect, it } from 'vitest';
import { placeToQuery, readPlaceFromUrl } from './urlState';

describe('readPlaceFromUrl', () => {
  it('lee lat, lon y lugar de la URL', () => {
    const place = readPlaceFromUrl('?lat=39.4739&lon=-0.3797&lugar=Valencia%2C+Comunidad+Valenciana%2C+Espa%C3%B1a');
    expect(place).toEqual({
      name: 'Valencia, Comunidad Valenciana, España',
      latitude: 39.4739,
      longitude: -0.3797,
    });
  });

  it('usa las coordenadas formateadas si falta el nombre', () => {
    expect(readPlaceFromUrl('?lat=40.4168&lon=-3.7038')?.name).toBe('40.42° N, 3.70° O');
    expect(readPlaceFromUrl('?lat=40.4168&lon=-3.7038&lugar=%20%20')?.name).toBe('40.42° N, 3.70° O');
  });

  it('ignora latitudes y longitudes fuera de rango o no numéricas', () => {
    expect(readPlaceFromUrl('')).toBeNull();
    expect(readPlaceFromUrl('?lat=40.4')).toBeNull();
    expect(readPlaceFromUrl('?lat=abc&lon=-3.7')).toBeNull();
    expect(readPlaceFromUrl('?lat=91&lon=0')).toBeNull();
    expect(readPlaceFromUrl('?lat=0&lon=181')).toBeNull();
  });

  it('acepta los límites válidos', () => {
    expect(readPlaceFromUrl('?lat=90&lon=180')).toMatchObject({ latitude: 90, longitude: 180 });
  });
});

describe('placeToQuery', () => {
  it('genera una query estable con 4 decimales y el nombre completo', () => {
    const query = placeToQuery({
      name: 'Madrid',
      admin1: 'Comunidad de Madrid',
      country: 'España',
      latitude: 40.41678,
      longitude: -3.70379,
    });
    expect(query).toBe('?lat=40.4168&lon=-3.7038&lugar=Madrid%2C+Comunidad+de+Madrid%2C+Espa%C3%B1a');
  });

  it('ida y vuelta conserva coordenadas y etiqueta', () => {
    const query = placeToQuery({ name: 'Lima', country: 'Perú', latitude: -12.0464, longitude: -77.0428 });
    expect(readPlaceFromUrl(query)).toEqual({ name: 'Lima, Perú', latitude: -12.0464, longitude: -77.0428 });
  });
});
