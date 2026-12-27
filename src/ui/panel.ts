import type { Forecast, Place, TempUnit } from '../types';
import {
  formatDayLabel,
  formatDayMonth,
  formatHour,
  formatTemp,
  uvLevel,
  windDirection,
} from '../lib/format';
import { escapeHtml } from '../lib/html';
import { uiIcon, weatherIcon } from '../lib/icons';
import { placeLabel, samePlace, shortPlaceName } from '../lib/places';
import { getDailyRanges, getSunInfo, getUpcomingHours } from '../lib/selectors';
import { describeWeather } from '../lib/weather';

export interface PanelModel {
  place: Place;
  forecast: Forecast;
  unit: TempUnit;
  favorites: Place[];
  isFavorite: boolean;
}

/** Esqueleto animado que se muestra mientras llega la primera previsión. */
export function renderLoadingPanel(): string {
  const chip = '<span class="sk sk--chip"></span>';
  const row = '<span class="sk sk--rowline"></span>';
  return (
    '<div class="skeleton" role="status" aria-label="Cargando la previsión del tiempo">' +
    '<div class="skeleton__row"><span class="sk sk--title"></span><span class="sk sk--circle"></span></div>' +
    '<span class="sk sk--meta"></span>' +
    '<div class="skeleton__hero"><span class="sk sk--temp"></span><span class="sk sk--icon"></span></div>' +
    '<span class="sk sk--line"></span>' +
    '<span class="sk sk--line sk--short"></span>' +
    '<div class="skeleton__grid">' +
    '<span class="sk sk--tile"></span><span class="sk sk--tile"></span>' +
    '<span class="sk sk--tile"></span><span class="sk sk--tile"></span>' +
    '</div>' +
    `<div class="skeleton__chips">${chip.repeat(6)}</div>` +
    `<div class="skeleton__rows">${row.repeat(5)}</div>` +
    '</div>'
  );
}

/** Estado de error con botón para reintentar. */
export function renderErrorPanel(message: string): string {
  return (
    '<div class="panel-state" role="alert">' +
    `<div class="panel-state__icon">${uiIcon('cloud-off')}</div>` +
    '<h2>No se pudo cargar la previsión</h2>' +
    `<p>${escapeHtml(message)}</p>` +
    `<button type="button" class="btn btn--primary" data-action="retry">${uiIcon('refresh')}Reintentar</button>` +
    '</div>'
  );
}

function renderFavorites(favorites: Place[], current: Place): string {
  if (favorites.length === 0) return '';
  const chips = favorites
    .map((place, index) => {
      const label = placeLabel(place);
      const active = samePlace(place, current);
      return (
        `<div class="fav-chip${active ? ' is-current' : ''}">` +
        `<button type="button" class="fav-chip__open" data-action="open-favorite" data-index="${index}" title="${escapeHtml(label)}">` +
        `${uiIcon('star-filled', 'fav-chip__star')}<span class="fav-chip__name">${escapeHtml(shortPlaceName(place))}</span>` +
        '</button>' +
        `<button type="button" class="fav-chip__remove" data-action="remove-favorite" data-index="${index}" aria-label="Quitar ${escapeHtml(shortPlaceName(place))} de guardados" title="Quitar de guardados">` +
        `${uiIcon('close')}</button>` +
        '</div>'
      );
    })
    .join('');

  return `<div class="favorites" role="group" aria-label="Lugares guardados">${chips}</div>`;
}

function rainBadge(probability: number | null): string {
  if (probability === null || probability < 5) {
    return '<span class="rain-badge rain-badge--empty" aria-hidden="true"></span>';
  }
  const value = Math.round(probability);
  return `<span class="rain-badge" title="Probabilidad de precipitación: ${value}%">${uiIcon('droplet')}${value}%</span>`;
}

function renderMetrics(forecast: Forecast, unit: TempUnit): string {
  const { current, daily } = forecast;
  const today = daily[0];
  const rainProbability = today?.precipitationProbabilityMax ?? null;
  const uv = today?.uvIndexMax ?? null;
  const degrees = Math.round(current.windDirection);
  const unitLabel = unit === 'f' ? 'grados Fahrenheit' : 'grados centígrados';

  const rainHint =
    current.precipitation > 0
      ? `Cayendo ahora: ${current.precipitation.toLocaleString('es-ES', { maximumFractionDigits: 1 })} mm`
      : 'Probabilidad hoy';

  return (
    '<ul class="metrics">' +
    '<li class="metric">' +
    `<span class="metric__label">${uiIcon('humidity')}Humedad</span>` +
    `<span class="metric__value">${Math.round(current.humidity)}<small>%</small></span>` +
    '<span class="metric__hint">Humedad relativa</span>' +
    '</li>' +
    '<li class="metric">' +
    `<span class="metric__label">${uiIcon('wind')}Viento</span>` +
    `<span class="metric__value">${Math.round(current.windSpeed)}<small>km/h</small></span>` +
    `<span class="metric__hint"><span class="wind-arrow" style="transform: rotate(${degrees + 180}deg)">${uiIcon('compass')}</span>Del ${windDirection(current.windDirection)}</span>` +
    '</li>' +
    '<li class="metric">' +
    `<span class="metric__label">${uiIcon('droplet')}Lluvia</span>` +
    (rainProbability === null
      ? '<span class="metric__value">—</span><span class="metric__hint">Sin datos</span>'
      : `<span class="metric__value">${Math.round(rainProbability)}<small>%</small></span><span class="metric__hint">${escapeHtml(rainHint)}</span>`) +
    '</li>' +
    '<li class="metric">' +
    `<span class="metric__label">${uiIcon('sun')}Índice UV</span>` +
    (uv === null
      ? '<span class="metric__value">—</span><span class="metric__hint">Sin datos</span>'
      : `<span class="metric__value">${Math.round(uv)}<small>máx.</small></span><span class="metric__hint">${uvLevel(uv)}</span>`) +
    '</li>' +
    '</ul>' +
    `<span class="sr-only">Temperatura en ${unitLabel}.</span>`
  );
}

function renderSunCard(forecast: Forecast): string {
  const sun = getSunInfo(forecast);
  if (!sun) return '';
  const percent = Math.round(sun.progress * 100);

  return (
    `<section class="sun-card${sun.isDay ? '' : ' is-night'}" aria-label="Amanecer y atardecer">` +
    '<div class="sun-card__row">' +
    `<span class="sun-card__end"><span class="sun-card__icon">${uiIcon('sunrise')}</span><span class="sun-card__text"><small>Amanecer</small><strong>${sun.sunrise}</strong></span></span>` +
    `<span class="sun-card__end sun-card__end--right"><span class="sun-card__text"><small>Atardecer</small><strong>${sun.sunset}</strong></span><span class="sun-card__icon">${uiIcon('sunset')}</span></span>` +
    '</div>' +
    `<div class="sun-card__track" role="img" aria-label="Avance del día: ${percent} %">` +
    `<span class="sun-card__fill" style="width:${(sun.progress * 100).toFixed(1)}%"></span>` +
    `<span class="sun-card__dot" style="left:${(sun.progress * 100).toFixed(1)}%"></span>` +
    '</div>' +
    '</section>'
  );
}

function renderHourly(forecast: Forecast, unit: TempUnit): string {
  const hours = getUpcomingHours(forecast, 24);
  if (hours.length === 0) return '';

  const items = hours
    .map((hour, index) => {
      const label = index === 0 ? 'Ahora' : formatHour(hour.time);
      const condition = describeWeather(hour.weatherCode).label;
      return (
        `<li class="hour${index === 0 ? ' hour--now' : ''}">` +
        `<span class="hour__time">${label}</span>` +
        `<span class="hour__icon" role="img" aria-label="${escapeHtml(condition)}" title="${escapeHtml(condition)}">${weatherIcon(hour.weatherCode, hour.isDay)}</span>` +
        `<span class="hour__temp">${formatTemp(hour.temperature, unit)}</span>` +
        rainBadge(hour.precipitationProbability) +
        '</li>'
      );
    })
    .join('');

  return (
    '<section class="section" aria-labelledby="hourly-title">' +
    '<h2 class="section__title" id="hourly-title">Próximas 24 horas</h2>' +
    `<ul class="hourly" tabindex="0" aria-label="Previsión por horas, desplázate horizontalmente">${items}</ul>` +
    '</section>'
  );
}

function renderDaily(forecast: Forecast, unit: TempUnit): string {
  const days = forecast.daily;
  if (days.length === 0) return '';
  const ranges = getDailyRanges(days);

  const items = days
    .map((day, index) => {
      const condition = describeWeather(day.weatherCode).label;
      const range = ranges[index] ?? { left: 0, width: 10 };
      return (
        `<li class="day${index === 0 ? ' day--today' : ''}">` +
        `<span class="day__name" title="${formatDayMonth(day.date)}">${formatDayLabel(day.date, index)}</span>` +
        `<span class="day__icon" role="img" aria-label="${escapeHtml(condition)}" title="${escapeHtml(condition)}">${weatherIcon(day.weatherCode, true)}</span>` +
        rainBadge(day.precipitationProbabilityMax) +
        `<span class="day__min">${formatTemp(day.tempMin, unit)}</span>` +
        `<span class="day__bar" aria-hidden="true"><span class="day__range" style="left:${range.left.toFixed(1)}%;width:${range.width.toFixed(1)}%"></span></span>` +
        `<span class="day__max">${formatTemp(day.tempMax, unit)}</span>` +
        '</li>'
      );
    })
    .join('');

  return (
    '<section class="section" aria-labelledby="daily-title">' +
    '<h2 class="section__title" id="daily-title">Próximos 7 días</h2>' +
    `<ul class="daily">${items}</ul>` +
    '</section>'
  );
}

/** Genera todo el contenido de la previsión para el panel lateral. */
export function renderWeatherPanel(model: PanelModel): string {
  const { place, forecast, unit, favorites, isFavorite } = model;
  const { current } = forecast;
  const today = forecast.daily[0];
  const condition = describeWeather(current.weatherCode).label;
  const label = placeLabel(place);
  const unitSpoken = unit === 'f' ? 'grados Fahrenheit' : 'grados centígrados';
  const tempNumber = formatTemp(current.temperature, unit).replace('°', '');
  const feelsLike = formatTemp(current.apparentTemperature, unit);
  const range = today
    ? ` · Máx. ${formatTemp(today.tempMax, unit)} / Mín. ${formatTemp(today.tempMin, unit)}`
    : '';

  return (
    '<div class="weather">' +
    renderFavorites(favorites, place) +
    '<header class="place">' +
    '<div class="place__row">' +
    `<div class="place__title"><span class="place__pin">${uiIcon('pin')}</span><h1 class="place__name" title="${escapeHtml(label)}">${escapeHtml(label)}</h1></div>` +
    `<button type="button" class="icon-btn star-btn${isFavorite ? ' is-active' : ''}" data-action="toggle-favorite" aria-pressed="${isFavorite}" aria-label="${isFavorite ? 'Quitar de lugares guardados' : 'Guardar lugar'}" title="${isFavorite ? 'Quitar de guardados' : 'Guardar lugar'}">${uiIcon(isFavorite ? 'star-filled' : 'star')}</button>` +
    '</div>' +
    `<p class="place__meta">${uiIcon('clock')}Actualizado a las ${formatHour(current.time)} · hora local</p>` +
    '</header>' +

    '<section class="now" aria-label="Tiempo actual">' +
    '<div class="now__main">' +
    `<div class="now__temp" role="img" aria-label="Temperatura actual: ${tempNumber} ${unitSpoken}"><span aria-hidden="true">${tempNumber}</span><span class="now__deg" aria-hidden="true">°</span></div>` +
    `<div class="now__icon" role="img" aria-label="${escapeHtml(condition)}">${weatherIcon(current.weatherCode, current.isDay)}</div>` +
    '</div>' +
    `<p class="now__condition">${escapeHtml(condition)}</p>` +
    `<p class="now__feels">Sensación térmica de ${feelsLike}${range}</p>` +
    '</section>' +

    renderMetrics(forecast, unit) +
    renderSunCard(forecast) +
    renderHourly(forecast, unit) +
    renderDaily(forecast, unit) +

    '<footer class="panel__footer">' +
    `<p>Datos meteorológicos de <a href="https://open-meteo.com/" target="_blank" rel="noopener noreferrer">Open-Meteo</a>${forecast.timezone ? ` · Zona horaria: ${escapeHtml(forecast.timezone)}` : ''}</p>` +
    '</footer>' +
    '</div>'
  );
}
