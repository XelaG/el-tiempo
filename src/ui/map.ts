import L from 'leaflet';
import type { TempUnit } from '../types';
import { formatTemp } from '../lib/format';
import { weatherIcon } from '../lib/icons';

// Teselas estándar de OpenStreetMap (gratuitas y sin clave). El aspecto oscuro
// se consigue invirtiendo los colores con CSS en .leaflet-tile-pane.
const TILE_URL = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
const ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a> contributors';

export interface WeatherMapOptions {
  /** Se llama al hacer clic en el mapa con coordenadas redondeadas a 5 decimales. */
  onPick: (latitude: number, longitude: number) => void;
  /** Se llama al interactuar con el mapa (para cerrar menús abiertos). */
  onInteract?: () => void;
}

export interface MapMarkerView {
  temperature: number;
  weatherCode: number;
  isDay: boolean;
  unit: TempUnit;
}

export class WeatherMap {
  private readonly map: L.Map;
  private readonly marker: L.Marker;
  private readonly resizeObserver: ResizeObserver;
  private readonly reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  private view: MapMarkerView | null = null;

  constructor(
    element: HTMLElement,
    center: { latitude: number; longitude: number },
    options: WeatherMapOptions,
  ) {
    this.map = L.map(element, {
      center: [center.latitude, center.longitude],
      zoom: 11,
      minZoom: 2,
      maxZoom: 19,
      zoomControl: false,
      attributionControl: true,
      worldCopyJump: true,
      zoomAnimation: !this.reduceMotion,
      fadeAnimation: !this.reduceMotion,
      markerZoomAnimation: !this.reduceMotion,
    });

    L.tileLayer(TILE_URL, {
      maxZoom: 19,
      attribution: ATTRIBUTION,
    }).addTo(this.map);

    L.control
      .zoom({ position: 'bottomright', zoomInTitle: 'Acercar', zoomOutTitle: 'Alejar' })
      .addTo(this.map);

    this.marker = L.marker([center.latitude, center.longitude], {
      icon: this.buildIcon(),
      interactive: false,
      keyboard: false,
      zIndexOffset: 500,
    }).addTo(this.map);

    this.map.on('click', (event: L.LeafletMouseEvent) => {
      options.onPick(
        Number(event.latlng.lat.toFixed(5)),
        Number(event.latlng.lng.toFixed(5)),
      );
    });

    this.map.on('click movestart dragstart zoomstart', () => options.onInteract?.());

    this.resizeObserver = new ResizeObserver(() => {
      this.map.invalidateSize({ animate: false });
    });
    this.resizeObserver.observe(element);
  }

  private buildIcon(): L.DivIcon {
    const view = this.view;
    const bubble =
      view === null
        ? '<div class="weather-marker__bubble weather-marker__bubble--loading"><span class="marker-spinner"></span></div>'
        : '<div class="weather-marker__bubble">' +
          `<span class="weather-marker__icon">${weatherIcon(view.weatherCode, view.isDay)}</span>` +
          `<span class="weather-marker__temp">${formatTemp(view.temperature, view.unit)}</span>` +
          '</div>';

    return L.divIcon({
      className: 'weather-marker',
      html:
        '<div class="weather-marker__inner">' +
        bubble +
        '<div class="weather-marker__tip"></div>' +
        '<div class="weather-marker__ping"></div>' +
        '</div>',
      iconSize: [0, 0],
    });
  }

  /** Coloca el marcador en un punto. Sin vista muestra el estado de carga. */
  setMarker(
    latitude: number,
    longitude: number,
    view: MapMarkerView | null,
    animatePop = false,
  ): void {
    this.view = view;
    this.marker.setLatLng([latitude, longitude]);
    this.marker.setIcon(this.buildIcon());

    if (animatePop) {
      const bubble = this.marker.getElement()?.querySelector('.weather-marker__bubble');
      bubble?.classList.add('is-popping');
    }
  }

  /** Mueve el mapa (con animación salvo preferencia de movimiento reducido). */
  flyTo(center: { latitude: number; longitude: number }, zoom: number): void {
    if (this.reduceMotion) {
      this.map.setView([center.latitude, center.longitude], zoom, { animate: false });
      return;
    }
    this.map.flyTo([center.latitude, center.longitude], zoom, { duration: 1.15 });
  }

  invalidate(): void {
    this.map.invalidateSize({ animate: false });
  }

  destroy(): void {
    this.resizeObserver.disconnect();
    this.map.remove();
  }
}
