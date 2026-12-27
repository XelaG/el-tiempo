export type WeatherKind =
  | 'clear'
  | 'partly-cloudy'
  | 'cloudy'
  | 'fog'
  | 'drizzle'
  | 'rain'
  | 'sleet'
  | 'snow'
  | 'showers'
  | 'snow-showers'
  | 'thunder';

export interface WeatherDescription {
  /** Texto en español para el código WMO. */
  label: string;
  /** Familia de icono que se dibuja para este código. */
  kind: WeatherKind;
}

/**
 * Códigos meteorológicos WMO que devuelve Open-Meteo.
 * @see https://open-meteo.com/en/docs
 */
const WEATHER_CODES: Record<number, WeatherDescription> = {
  0: { label: 'Despejado', kind: 'clear' },
  1: { label: 'Mayormente despejado', kind: 'partly-cloudy' },
  2: { label: 'Parcialmente nublado', kind: 'partly-cloudy' },
  3: { label: 'Nublado', kind: 'cloudy' },
  45: { label: 'Niebla', kind: 'fog' },
  48: { label: 'Niebla helada', kind: 'fog' },
  51: { label: 'Llovizna ligera', kind: 'drizzle' },
  53: { label: 'Llovizna moderada', kind: 'drizzle' },
  55: { label: 'Llovizna intensa', kind: 'drizzle' },
  56: { label: 'Llovizna helada ligera', kind: 'sleet' },
  57: { label: 'Llovizna helada intensa', kind: 'sleet' },
  61: { label: 'Lluvia ligera', kind: 'rain' },
  63: { label: 'Lluvia moderada', kind: 'rain' },
  65: { label: 'Lluvia fuerte', kind: 'rain' },
  66: { label: 'Lluvia helada ligera', kind: 'sleet' },
  67: { label: 'Lluvia helada fuerte', kind: 'sleet' },
  71: { label: 'Nieve ligera', kind: 'snow' },
  73: { label: 'Nieve moderada', kind: 'snow' },
  75: { label: 'Nieve fuerte', kind: 'snow' },
  77: { label: 'Granos de nieve', kind: 'snow' },
  80: { label: 'Chubascos ligeros', kind: 'showers' },
  81: { label: 'Chubascos moderados', kind: 'showers' },
  82: { label: 'Chubascos fuertes', kind: 'showers' },
  85: { label: 'Chubascos de nieve ligeros', kind: 'snow-showers' },
  86: { label: 'Chubascos de nieve fuertes', kind: 'snow-showers' },
  95: { label: 'Tormenta eléctrica', kind: 'thunder' },
  96: { label: 'Tormenta con granizo', kind: 'thunder' },
  99: { label: 'Tormenta fuerte con granizo', kind: 'thunder' },
};

export function describeWeather(code: number): WeatherDescription {
  return WEATHER_CODES[code] ?? { label: 'Sin datos', kind: 'cloudy' };
}

/** Códigos que se dibujan con menos precipitación (lluvia/nieve ligera). */
export const LIGHT_PRECIPITATION = new Set([51, 56, 61, 66, 71, 80, 85]);
/** Códigos que se dibujan con más precipitación (lluvia/nieve fuerte). */
export const HEAVY_PRECIPITATION = new Set([55, 57, 65, 67, 75, 82, 86, 99]);
