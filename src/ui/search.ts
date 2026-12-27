import { searchPlaces } from '../api/geocoding';
import { escapeHtml } from '../lib/html';
import { uiIcon } from '../lib/icons';
import { placeSubtitle } from '../lib/places';
import type { Place } from '../types';

const DEBOUNCE_MS = 280;
const MIN_QUERY_LENGTH = 2;

export interface SearchOptions {
  onSelect: (place: Place) => void;
  onLocate: () => void;
}

export interface SearchController {
  close: () => void;
  setLocating: (locating: boolean) => void;
}

type SearchStatus = 'idle' | 'loading' | 'done' | 'error';

/** Conecta el buscador del HTML con la geocodificación y el autocompletado. */
export function initSearch(options: SearchOptions): SearchController {
  const root = document.getElementById('search');
  const input = document.getElementById('search-input') as HTMLInputElement | null;
  const clearButton = document.getElementById('search-clear');
  const locateButton = document.getElementById('locate-btn');
  const list = document.getElementById('search-results');

  if (!root || !input || !clearButton || !locateButton || !list) {
    throw new Error('No se encontró el marcado del buscador.');
  }

  let results: Place[] = [];
  let activeIndex = -1;
  let status: SearchStatus = 'idle';
  let open = false;
  let lastQuery = '';
  let debounceTimer: number | undefined;
  let request: AbortController | null = null;
  let locating = false;

  function render(): void {
    list!.hidden = !open;
    input!.setAttribute('aria-expanded', String(open));

    if (!open) {
      input!.removeAttribute('aria-activedescendant');
      return;
    }

    if (status === 'loading') {
      list!.innerHTML =
        '<li class="search__status" role="presentation"><span class="mini-spinner" aria-hidden="true"></span>Buscando lugares…</li>';
      input!.removeAttribute('aria-activedescendant');
      return;
    }

    if (status === 'error') {
      list!.innerHTML =
        '<li class="search__status search__status--error" role="presentation">No se pudo buscar. Revisa tu conexión e inténtalo de nuevo.</li>';
      input!.removeAttribute('aria-activedescendant');
      return;
    }

    if (results.length === 0) {
      list!.innerHTML =
        `<li class="search__status" role="presentation">No se encontraron lugares para «${escapeHtml(lastQuery)}». Prueba con otro nombre.</li>`;
      input!.removeAttribute('aria-activedescendant');
      return;
    }

    list!.innerHTML = results
      .map((place, index) => {
        const subtitle = placeSubtitle(place);
        const active = index === activeIndex;
        return (
          `<li class="search__option${active ? ' is-active' : ''}" id="search-option-${index}" role="option" aria-selected="${active}" data-index="${index}">` +
          `<span class="search__option-pin">${uiIcon('pin')}</span>` +
          '<span class="search__option-text">' +
          `<span class="search__option-name">${escapeHtml(place.name)}</span>` +
          (subtitle ? `<span class="search__option-sub">${escapeHtml(subtitle)}</span>` : '') +
          '</span>' +
          (place.countryCode ? `<span class="search__option-code">${escapeHtml(place.countryCode)}</span>` : '') +
          '</li>'
        );
      })
      .join('');

    if (activeIndex >= 0) {
      input!.setAttribute('aria-activedescendant', `search-option-${activeIndex}`);
      document.getElementById(`search-option-${activeIndex}`)?.scrollIntoView({ block: 'nearest' });
    } else {
      input!.removeAttribute('aria-activedescendant');
    }
  }

  function close(): void {
    window.clearTimeout(debounceTimer);
    request?.abort();
    request = null;
    open = false;
    activeIndex = -1;
    render();
  }

  function select(place: Place): void {
    input!.value = place.name;
    clearButton!.hidden = false;
    open = false;
    window.clearTimeout(debounceTimer);
    request?.abort();
    render();
    input!.blur();
    options.onSelect(place);
  }

  function runSearch(rawQuery: string): void {
    const query = rawQuery.trim();
    lastQuery = query;
    if (query.length < MIN_QUERY_LENGTH) {
      close();
      return;
    }

    request?.abort();
    const controller = new AbortController();
    request = controller;
    status = 'loading';
    results = [];
    activeIndex = -1;
    open = true;
    render();

    searchPlaces(query, controller.signal)
      .then((places) => {
        if (controller.signal.aborted || input!.value.trim() !== query) return;
        results = places;
        status = 'done';
        activeIndex = places.length > 0 ? 0 : -1;
        render();
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        if (error instanceof DOMException && error.name === 'AbortError') return;
        results = [];
        status = 'error';
        render();
      });
  }

  input.addEventListener('input', () => {
    clearButton.hidden = input.value.length === 0;
    window.clearTimeout(debounceTimer);
    request?.abort();

    const value = input.value;
    if (value.trim().length < MIN_QUERY_LENGTH) {
      status = 'idle';
      results = [];
      activeIndex = -1;
      open = false;
      render();
      return;
    }

    status = 'loading';
    results = [];
    activeIndex = -1;
    lastQuery = value.trim();
    open = true;
    render();
    debounceTimer = window.setTimeout(() => runSearch(input.value), DEBOUNCE_MS);
  });

  input.addEventListener('keydown', (event: KeyboardEvent) => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      if (!open || results.length === 0) return;
      event.preventDefault();
      const delta = event.key === 'ArrowDown' ? 1 : -1;
      activeIndex = (activeIndex + delta + results.length) % results.length;
      render();
      return;
    }

    if (event.key === 'Enter') {
      event.preventDefault();
      if (status === 'loading' || !open) {
        window.clearTimeout(debounceTimer);
        if (input.value.trim().length >= MIN_QUERY_LENGTH) runSearch(input.value);
        return;
      }
      const place = results[activeIndex] ?? results[0];
      if (place) select(place);
      return;
    }

    if (event.key === 'Escape' && open) {
      event.preventDefault();
      close();
    }
  });

  clearButton.addEventListener('click', () => {
    input.value = '';
    clearButton.hidden = true;
    close();
    input.focus();
  });

  locateButton.addEventListener('click', () => {
    if (!locating) options.onLocate();
  });

  // Seleccionar con ratón o táctil. Se usa mousedown para que el campo no pierda
  // el foco antes de que el clic se procese.
  list.addEventListener('mousedown', (event: MouseEvent) => {
    const target = event.target as Element | null;
    const item = target?.closest<HTMLElement>('.search__option');
    if (!item) return;
    event.preventDefault();
    const place = results[Number(item.dataset.index)];
    if (place) select(place);
  });

  list.addEventListener('pointermove', (event: PointerEvent) => {
    if (event.pointerType === 'touch') return;
    const target = event.target as Element | null;
    const item = target?.closest<HTMLElement>('.search__option');
    if (!item) return;
    const index = Number(item.dataset.index);
    if (Number.isInteger(index) && index !== activeIndex && index >= 0 && index < results.length) {
      activeIndex = index;
      render();
    }
  });

  input.addEventListener('focus', () => {
    if (input.value.trim().length >= MIN_QUERY_LENGTH && status === 'done') {
      open = true;
      render();
    }
  });

  root.addEventListener('focusout', () => {
    window.setTimeout(() => {
      if (!root.contains(document.activeElement)) close();
    }, 0);
  });

  document.addEventListener('pointerdown', (event: PointerEvent) => {
    if (open && !root.contains(event.target as Node)) close();
  });

  return {
    close,
    setLocating(next: boolean) {
      locating = next;
      locateButton.classList.toggle('is-locating', next);
      locateButton.setAttribute('aria-busy', String(next));
      (locateButton as HTMLButtonElement).disabled = next;
    },
  };
}
