import type { DailyPoint, Forecast, HourlyPoint } from '../types';

const API_URL = 'https://api.open-meteo.com/v1/forecast';

const CURRENT_FIELDS =
  'temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,weather_code,cloud_cover,wind_speed_10m,wind_direction_10m';
const HOURLY_FIELDS = 'temperature_2m,precipitation_probability,weather_code,is_day';
const DAILY_FIELDS =
  'weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,precipitation_probability_max,uv_index_max';

interface RawCurrent {
  time?: string;
  temperature_2m?: number;
  relative_humidity_2m?: number;
  apparent_temperature?: number;
  is_day?: number;
  precipitation?: number;
  weather_code?: number;
  cloud_cover?: number;
  wind_speed_10m?: number;
  wind_direction_10m?: number;
}

interface RawHourly {
  time?: string[];
  temperature_2m?: number[];
  precipitation_probability?: Array<number | null>;
  weather_code?: number[];
  is_day?: number[];
}

interface RawDaily {
  time?: string[];
  weather_code?: number[];
  temperature_2m_max?: number[];
  temperature_2m_min?: number[];
  sunrise?: string[];
  sunset?: string[];
  precipitation_probability_max?: Array<number | null>;
  uv_index_max?: Array<number | null>;
}

interface RawForecast {
  timezone?: string;
  utc_offset_seconds?: number;
  current?: RawCurrent;
  hourly?: RawHourly;
  daily?: RawDaily;
}

function num(value: unknown, fallback = 0): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

function optNum(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

function mapForecast(raw: RawForecast): Forecast {
  const currentRaw = raw.current ?? {};
  const hourlyRaw = raw.hourly ?? {};
  const dailyRaw = raw.daily ?? {};

  const current = {
    time: String(currentRaw.time ?? ''),
    temperature: num(currentRaw.temperature_2m),
    apparentTemperature: num(currentRaw.apparent_temperature, num(currentRaw.temperature_2m)),
    humidity: num(currentRaw.relative_humidity_2m),
    isDay: currentRaw.is_day === 1,
    precipitation: num(currentRaw.precipitation),
    weatherCode: num(currentRaw.weather_code),
    cloudCover: num(currentRaw.cloud_cover),
    windSpeed: num(currentRaw.wind_speed_10m),
    windDirection: num(currentRaw.wind_direction_10m),
  };

  const hourlyTimes = hourlyRaw.time ?? [];
  const hourly: HourlyPoint[] = hourlyTimes.map((time, index) => ({
    time,
    temperature: num(hourlyRaw.temperature_2m?.[index]),
    precipitationProbability: optNum(hourlyRaw.precipitation_probability?.[index]),
    weatherCode: num(hourlyRaw.weather_code?.[index]),
    isDay: hourlyRaw.is_day?.[index] !== 0,
  }));

  const dailyTimes = dailyRaw.time ?? [];
  const daily: DailyPoint[] = dailyTimes.map((date, index) => ({
    date,
    weatherCode: num(dailyRaw.weather_code?.[index]),
    tempMax: num(dailyRaw.temperature_2m_max?.[index]),
    tempMin: num(dailyRaw.temperature_2m_min?.[index]),
    sunrise: String(dailyRaw.sunrise?.[index] ?? ''),
    sunset: String(dailyRaw.sunset?.[index] ?? ''),
    precipitationProbabilityMax: optNum(dailyRaw.precipitation_probability_max?.[index]),
    uvIndexMax: optNum(dailyRaw.uv_index_max?.[index]),
  }));

  return {
    timezone: String(raw.timezone ?? ''),
    utcOffsetSeconds: num(raw.utc_offset_seconds),
    current,
    hourly,
    daily,
  };
}

/** Obtiene la previsión actual, por horas y diaria de Open-Meteo. */
export async function fetchForecast(
  latitude: number,
  longitude: number,
  signal?: AbortSignal,
): Promise<Forecast> {
  const params = new URLSearchParams({
    latitude: latitude.toFixed(4),
    longitude: longitude.toFixed(4),
    current: CURRENT_FIELDS,
    hourly: HOURLY_FIELDS,
    daily: DAILY_FIELDS,
    timezone: 'auto',
    forecast_days: '7',
    wind_speed_unit: 'kmh',
  });

  const response = await fetch(`${API_URL}?${params.toString()}`, { signal });
  if (!response.ok) {
    throw new Error(`El servicio meteorológico respondió con un error (${response.status}).`);
  }

  let data: RawForecast;
  try {
    data = (await response.json()) as RawForecast;
  } catch {
    throw new Error('La respuesta del servicio meteorológico no es válida.');
  }

  if (!data || !data.current || !data.hourly?.time?.length || !data.daily?.time?.length) {
    throw new Error('La respuesta del servicio meteorológico está incompleta.');
  }

  return mapForecast(data);
}
