import '@fontsource-variable/outfit';
import 'leaflet/dist/leaflet.css';
import './style.css';

import { reverseGeocode } from './api/geocoding';
import { fetchForecast } from './api/openMeteo';
import { formatCoords, formatTemp } from './lib/format';
import { DEFAULT_PLACE, normalizeCoords, samePlace, shortPlaceName, toPlace } from './lib/places';
import { registerServiceWorker, setupInstallButton } from './lib/pwa';
import {
  loadFavorites,
  loadLastPlace,
  loadUnit,
  saveFavorites,
  saveLastPlace,
  saveUnit,
} from './lib/storage';
import { readPlaceFromUrl, writePlaceToUrl } from './lib/urlState';
import type { Forecast, Place, TempUnit } from './types';
import { WeatherMap } from './ui/map';
import {
  renderErrorPanel,
  renderLoadingPanel,
  renderWeatherPanel,
} from './ui/panel';
import { initSearch } from './ui/search';

/* -------------------------------------------------------------------------- */
/*  Elementos y estado                                                        */
/* -------------------------------------------------------------------------- */

function mustGet<T extends HTMLElement>(id: string): T {
  const element = document.getElementById(id);
  if (!element) throw new Error(`Falta el elemento #${id} en index.html`);
  return element as T;
}

const panel = mustGet<HTMLElement>('panel');
const mapElement = mustGet<HTMLElement>('map');
const toastHost = mustGet<HTMLElement>('toasts');
const unitButtons = Array.from(document.querySelectorAll<HTMLButtonElement>('.unit-toggle__btn'));
const installButton = mustGet<HTMLButtonElement>('install-btn');

const MAX_FAVORITES = 12;
const REVERSE_DELAY_MS = 350;

const state = {
  place: readPlaceFromUrl(window.location.search) ?? loadLastPlace() ?? DEFAULT_PLACE,
  forecast: null as Forecast | null,
  status: 'loading' as 'loading' | 'ready' | 'error',
  error: '',
  unit: loadUnit(),
  favorites: loadFavorites(),
  locating: false,
};

/** Identificador de la selección actual: descarta respuestas de selecciones antiguas. */
let selectionSeq = 0;
let forecastRequest: AbortController | null = null;
let reverseRequest: AbortController | null = null;
let reverseTimer: number | undefined;

/* -------------------------------------------------------------------------- */
/*  Avisos (toasts)                                                           */
/* -------------------------------------------------------------------------- */

function toast(message: string, tone: 'info' | 'error' = 'info'): void {
  while (toastHost.children.length >= 3) toastHost.firstElementChild?.remove();
  const element = document.createElement('div');
  element.className = `toast toast--${tone}`;
  element.textContent = message;
  toastHost.append(element);
  requestAnimationFrame(() => element.classList.add('is-visible'));
  window.setTimeout(() => {
    element.classList.remove('is-visible');
    window.setTimeout(() => element.remove(), 350);
  }, 3800);
}

/* -------------------------------------------------------------------------- */
/*  Favoritos                                                                 */
/* -------------------------------------------------------------------------- */

function isFavorite(place: Place): boolean {
  return state.favorites.some((favorite) => samePlace(favorite, place));
}

function persistFavorites(): void {
  saveFavorites(state.favorites);
}

function toggleFavorite(): void {
  if (isFavorite(state.place)) {
    state.favorites = state.favorites.filter((favorite) => !samePlace(favorite, state.place));
    toast(`«${shortPlaceName(state.place)}» eliminado de guardados`);
  } else {
    if (state.favorites.length >= MAX_FAVORITES) {
      toast(`Solo puedes guardar ${MAX_FAVORITES} lugares. Quita alguno para añadir otro.`, 'error');
      return;
    }
    state.favorites = [...state.favorites, state.place];
    toast(`«${shortPlaceName(state.place)}» guardado en tus lugares`);
  }
  persistFavorites();
  renderPanel(true);
}

function removeFavorite(index: number): void {
  const place = state.favorites[index];
  if (!place) return;
  state.favorites = state.favorites.filter((_, position) => position !== index);
  persistFavorites();
  toast(`«${shortPlaceName(place)}» eliminado de guardados`);
  renderPanel(true);
}

function openFavorite(index: number): void {
  const place = state.favorites[index];
  if (!place || samePlace(place, state.place)) return;
  beginSelection(place, { fly: true, zoom: 11 });
}

/* -------------------------------------------------------------------------- */
/*  Render                                                                    */
/* -------------------------------------------------------------------------- */

function markerView() {
  if (!state.forecast) return null;
  const current = state.forecast.current;
  return {
    temperature: current.temperature,
    weatherCode: current.weatherCode,
    isDay: current.isDay,
    unit: state.unit,
  };
}

function renderPanel(keepScroll = true): void {
  const previousScroll = keepScroll ? panel.scrollTop : 0;
  panel.setAttribute('aria-busy', String(state.status === 'loading'));

  if (state.status === 'error') {
    panel.innerHTML = renderErrorPanel(state.error);
  } else if (state.forecast) {
    panel.innerHTML = renderWeatherPanel({
      place: state.place,
      forecast: state.forecast,
      unit: state.unit,
      favorites: state.favorites,
      isFavorite: isFavorite(state.place),
    });
  } else {
    panel.innerHTML = renderLoadingPanel();
  }

  panel.scrollTop = state.forecast && state.status === 'ready' ? previousScroll : 0;
}

function updateTitle(): void {
  if (state.forecast && state.status === 'ready') {
    const temp = formatTemp(state.forecast.current.temperature, state.unit);
    document.title = `${temp} ${shortPlaceName(state.place)} · El Tiempo`;
  } else {
    document.title = 'El Tiempo · Temperatura y previsión en cualquier lugar';
  }
}

function syncUnitButtons(): void {
  for (const button of unitButtons) {
    const active = button.dataset.unit === state.unit;
    button.classList.toggle('is-active', active);
    button.setAttribute('aria-pressed', String(active));
  }
}

function setUnit(unit: TempUnit): void {
  if (state.unit === unit) return;
  state.unit = unit;
  saveUnit(unit);
  syncUnitButtons();
  renderPanel(true);
  if (state.forecast && state.status === 'ready') {
    weatherMap.setMarker(state.place.latitude, state.place.longitude, markerView());
  }
  updateTitle();
}

/* -------------------------------------------------------------------------- */
/*  Carga de datos                                                            */
/* -------------------------------------------------------------------------- */

function describeError(error: unknown): string {
  if (error instanceof TypeError) {
    return 'No se pudo conectar con el servicio meteorológico. Comprueba tu conexión a internet.';
  }
  if (error instanceof Error && error.message) return error.message;
  return 'Ha ocurrido un problema inesperado. Inténtalo de nuevo.';
}

function commitPlace(place: Place): void {
  writePlaceToUrl(place);
  saveLastPlace(place);
}

async function loadForecast(seq: number, place: Place): Promise<void> {
  forecastRequest?.abort();
  const controller = new AbortController();
  forecastRequest = controller;

  try {
    const forecast = await fetchForecast(place.latitude, place.longitude, controller.signal);
    if (seq !== selectionSeq) return;
    state.forecast = forecast;
    state.status = 'ready';
    weatherMap.setMarker(place.latitude, place.longitude, markerView(), true);
    renderPanel();
    updateTitle();
  } catch (error) {
    if (controller.signal.aborted || seq !== selectionSeq) return;
    state.forecast = null;
    state.status = 'error';
    state.error = describeError(error);
    renderPanel(false);
    updateTitle();
  }
}

/**
 * Cambia la ubicación activa: actualiza URL, marcador, estado de carga y lanza
 * la petición de previsión. Las peticiones antiguas se cancelan o se ignoran.
 */
function beginSelection(
  place: Place,
  options: { fly?: boolean; zoom?: number; persist?: boolean } = {},
): void {
  selectionSeq += 1;
  const seq = selectionSeq;
  cancelReverse();

  state.place = place;
  state.forecast = null;
  state.status = 'loading';
  state.error = '';

  if (options.persist !== false) commitPlace(place);

  renderPanel(false);
  updateTitle();
  if (options.fly) weatherMap.flyTo(place, options.zoom ?? 11);
  weatherMap.setMarker(place.latitude, place.longitude, null);

  void loadForecast(seq, place);
}

function cancelReverse(): void {
  window.clearTimeout(reverseTimer);
  reverseRequest?.abort();
  reverseRequest = null;
}

/**
 * Selecciona un punto por coordenadas (clic en el mapa o geolocalización).
 * Muestra la previsión de inmediato y completa el nombre con geocodificación inversa.
 */
function pickPoint(
  latitude: number,
  longitude: number,
  options: { fly?: boolean; zoom?: number; provisionalName?: string } = {},
): void {
  const coords = normalizeCoords(latitude, longitude);
  const provisional: Place = {
    name: options.provisionalName ?? formatCoords(coords.latitude, coords.longitude),
    latitude: coords.latitude,
    longitude: coords.longitude,
  };

  beginSelection(provisional, { fly: options.fly, zoom: options.zoom });
  const seq = selectionSeq;

  // Pequeño retardo para respetar el límite de peticiones de Nominatim y agrupar clics seguidos.
  reverseTimer = window.setTimeout(
    () => {
      reverseRequest?.abort();
      const controller = new AbortController();
      reverseRequest = controller;

      void reverseGeocode(coords.latitude, coords.longitude, controller.signal).then((resolved) => {
        if (seq !== selectionSeq || !resolved?.name) return;
        const place = toPlace({
          ...provisional,
          ...resolved,
          latitude: coords.latitude,
          longitude: coords.longitude,
        });
        state.place = place;
        commitPlace(place);
        renderPanel(true);
        updateTitle();
      });
    },
    options.provisionalName ? 0 : REVERSE_DELAY_MS,
  );
}

/* -------------------------------------------------------------------------- */
/*  Geolocalización                                                           */
/* -------------------------------------------------------------------------- */

function locateUser(): void {
  search.close();
  if (state.locating) return;

  if (!('geolocation' in navigator)) {
    toast('Tu navegador no permite obtener la ubicación. Busca el lugar o selecciónalo en el mapa.', 'error');
    return;
  }

  const startedAt = selectionSeq;
  state.locating = true;
  search.setLocating(true);

  const finish = (): void => {
    state.locating = false;
    search.setLocating(false);
  };

  navigator.geolocation.getCurrentPosition(
    (position) => {
      finish();
      // Si mientras tanto se eligió otro lugar, no se pisa esa selección.
      if (selectionSeq !== startedAt) return;
      pickPoint(position.coords.latitude, position.coords.longitude, {
        fly: true,
        zoom: 12,
        provisionalName: 'Tu ubicación',
      });
    },
    (error) => {
      finish();
      let message = 'No se pudo obtener tu ubicación. Busca el lugar o selecciónalo en el mapa.';
      if (error.code === error.PERMISSION_DENIED) {
        message = 'Permiso de ubicación denegado. Actívalo en tu navegador o busca el lugar en el mapa.';
      } else if (error.code === error.TIMEOUT) {
        message = 'Se agotó el tiempo para obtener tu ubicación. Inténtalo de nuevo.';
      } else if (error.code === error.POSITION_UNAVAILABLE) {
        message = 'Tu ubicación no está disponible en este momento.';
      }
      toast(message, 'error');
    },
    { enableHighAccuracy: false, timeout: 12000, maximumAge: 300000 },
  );
}

/* -------------------------------------------------------------------------- */
/*  Interfaz: buscador, mapa, unidades y panel                                */
/* -------------------------------------------------------------------------- */

const search = initSearch({
  onSelect: (place) => beginSelection(toPlace(place), { fly: true, zoom: 11 }),
  onLocate: locateUser,
});

const weatherMap = new WeatherMap(mapElement, state.place, {
  onPick: (latitude, longitude) => {
    search.close();
    pickPoint(latitude, longitude);
  },
  onInteract: () => search.close(),
});

for (const button of unitButtons) {
  button.addEventListener('click', () => setUnit(button.dataset.unit === 'f' ? 'f' : 'c'));
}

panel.addEventListener('click', (event) => {
  const target = (event.target as Element | null)?.closest<HTMLElement>('[data-action]');
  if (!target) return;
  const action = target.dataset.action;

  if (action === 'retry') {
    beginSelection(state.place, { persist: false });
  } else if (action === 'toggle-favorite') {
    toggleFavorite();
  } else if (action === 'open-favorite') {
    openFavorite(Number(target.dataset.index));
  } else if (action === 'remove-favorite') {
    removeFavorite(Number(target.dataset.index));
  }
});

/* -------------------------------------------------------------------------- */
/*  Arranque                                                                  */
/* -------------------------------------------------------------------------- */

setupInstallButton(installButton, () => {
  toast('El Tiempo se ha instalado en tu dispositivo');
});

syncUnitButtons();
beginSelection(state.place, { persist: false });
registerServiceWorker();
