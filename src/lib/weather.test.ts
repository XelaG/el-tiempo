import { describe, expect, it } from 'vitest';
import { describeWeather, HEAVY_PRECIPITATION, LIGHT_PRECIPITATION } from './weather';

describe('describeWeather', () => {
  it('traduce los códigos WMO más habituales al español', () => {
    expect(describeWeather(0)).toEqual({ label: 'Despejado', kind: 'clear' });
    expect(describeWeather(2)).toEqual({ label: 'Parcialmente nublado', kind: 'partly-cloudy' });
    expect(describeWeather(3)).toEqual({ label: 'Nublado', kind: 'cloudy' });
    expect(describeWeather(45)).toEqual({ label: 'Niebla', kind: 'fog' });
    expect(describeWeather(61)).toEqual({ label: 'Lluvia ligera', kind: 'rain' });
    expect(describeWeather(73)).toEqual({ label: 'Nieve moderada', kind: 'snow' });
    expect(describeWeather(81)).toEqual({ label: 'Chubascos moderados', kind: 'showers' });
    expect(describeWeather(95)).toEqual({ label: 'Tormenta eléctrica', kind: 'thunder' });
    expect(describeWeather(99)).toEqual({ label: 'Tormenta fuerte con granizo', kind: 'thunder' });
  });

  it('devuelve un valor neutro para códigos desconocidos', () => {
    expect(describeWeather(-1)).toEqual({ label: 'Sin datos', kind: 'cloudy' });
    expect(describeWeather(1234)).toEqual({ label: 'Sin datos', kind: 'cloudy' });
  });

  it('los conjuntos de precipitación solo contienen códigos con descripción', () => {
    for (const code of [...LIGHT_PRECIPITATION, ...HEAVY_PRECIPITATION]) {
      expect(describeWeather(code).label).not.toBe('Sin datos');
    }
  });
});
