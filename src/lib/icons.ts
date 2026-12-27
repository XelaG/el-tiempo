import {
  describeWeather,
  HEAVY_PRECIPITATION,
  LIGHT_PRECIPITATION,
} from './weather';

/* -------------------------------------------------------------------------- */
/*  Iconos de interfaz (24x24, trazo)                                         */
/* -------------------------------------------------------------------------- */

const UI_PATHS = {
  search: '<circle cx="11" cy="11" r="7"/><path d="m20.5 20.5-4-4"/>',
  close: '<path d="M6 6l12 12M18 6 6 18"/>',
  locate: '<path d="M3 11 22 2l-9 19-2-8-8-2Z"/>',
  pin: '<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/>',
  star: '<path d="m12 2.8 2.9 5.9 6.5.9-4.7 4.6 1.1 6.5L12 17.6l-5.8 3.1 1.1-6.5-4.7-4.6 6.5-.9L12 2.8Z"/>',
  'star-filled':
    '<path d="m12 2.8 2.9 5.9 6.5.9-4.7 4.6 1.1 6.5L12 17.6l-5.8 3.1 1.1-6.5-4.7-4.6 6.5-.9L12 2.8Z" fill="currentColor"/>',
  wind: '<path d="M9.6 4.6A2 2 0 1 1 11 8H2"/><path d="M17.7 7.7a2.5 2.5 0 1 1 1.8 4.3H2"/><path d="M12.6 19.4A2 2 0 1 0 14 16H2"/>',
  droplet: '<path d="M12 2.7s6.5 6.6 6.5 11.3a6.5 6.5 0 0 1-13 0C5.5 9.3 12 2.7 12 2.7Z"/>',
  humidity:
    '<path d="M12 3.2s5.8 6 5.8 10.2a5.8 5.8 0 0 1-11.6 0C6.2 9.2 12 3.2 12 3.2Z"/><path d="M9.6 14.3c.4.9 1.3 1.5 2.4 1.7"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M6.3 17.7l-1.4 1.4M19.1 4.9l-1.4 1.4"/>',
  sunrise:
    '<path d="M12 2.5v6M8.5 6 12 2.5 15.5 6M3 18h18M5.5 22h13"/><path d="M8 15a4 4 0 0 1 8 0"/>',
  sunset:
    '<path d="M12 8.5v-6M8.5 5 12 8.5 15.5 5M3 18h18M5.5 22h13"/><path d="M8 15a4 4 0 0 1 8 0"/>',
  cloud: '<path d="M17.5 19H9a7 7 0 1 1 6.7-9h1.8a4.5 4.5 0 1 1 0 9Z"/>',
  'cloud-off':
    '<path d="M3 3l18 18"/><path d="M8.6 6.4A5.2 5.2 0 0 1 17 8.5h.5a4 4 0 0 1 3.2 6.4"/><path d="M16.6 19H7a5 5 0 0 1-4.4-7.4"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.2 2"/>',
  refresh:
    '<path d="M20 11a8 8 0 0 0-14.9-3M4 4v4h4M4 13a8 8 0 0 0 14.9 3M20 20v-4h-4"/>',
  pointer: '<path d="M5 3l14 7-6.2 1.9L10 18 5 3Z"/><path d="m12.8 11.9 4.7 6.6"/>',
  thermometer:
    '<path d="M14 14.8V5a2 2 0 0 0-4 0v9.8a4 4 0 1 0 4 0Z"/>',
  compass: '<path d="M12 2 19 21l-7-4-7 4L12 2Z"/>',
} as const;

export type UiIconName = keyof typeof UI_PATHS;

/** Devuelve un icono de interfaz como SVG inline que hereda el color del texto. */
export function uiIcon(name: UiIconName, className = ''): string {
  return `<svg class="ui-icon${className ? ` ${className}` : ''}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${UI_PATHS[name]}</svg>`;
}

/* -------------------------------------------------------------------------- */
/*  Iconos del tiempo (64x64, color)                                          */
/* -------------------------------------------------------------------------- */

const SUN_RAYS = Array.from({ length: 8 }, (_, index) => {
  const angle = (Math.PI / 4) * index;
  const inner = 19.5;
  const outer = 25.5;
  const x1 = (32 + Math.cos(angle) * inner).toFixed(1);
  const y1 = (32 + Math.sin(angle) * inner).toFixed(1);
  const x2 = (32 + Math.cos(angle) * outer).toFixed(1);
  const y2 = (32 + Math.sin(angle) * outer).toFixed(1);
  return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/>`;
}).join('');

const CLOUD_PATH =
  'M43.75 47.5H22.5a17.5 17.5 0 1 1 16.775-22.5h4.475a11.25 11.25 0 1 1 0 22.5Z';

function sunShape(): string {
  return (
    '<g class="wi-sun">' +
    `<g class="wi-sun__rays" stroke="#FFC857" stroke-width="4.2" stroke-linecap="round">${SUN_RAYS}</g>` +
    '<circle cx="32" cy="32" r="10.5" fill="#FFC857"/>' +
    '<circle cx="28.8" cy="28.8" r="3.1" fill="#FFE8AD" opacity=".75"/>' +
    '</g>'
  );
}

function moonShape(withStars = true): string {
  const stars = withStars
    ? '<g fill="#FFE08A">' +
      '<path d="M46 10.5l1.5 3.2 3.2 1.5-3.2 1.5-1.5 3.2-1.5-3.2-3.2-1.5 3.2-1.5z"/>' +
      '<path d="M54.5 24l1 2.1 2.1 1-2.1 1-1 2.1-1-2.1-2.1-1 2.1-1z" opacity=".8"/>' +
      '</g>'
    : '';
  return (
    '<g class="wi-moon">' +
    '<g transform="translate(1 1) scale(2.6)"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" fill="#E4ECFF"/></g>' +
    stars +
    '</g>'
  );
}

function cloudShape(transform: string, fill = '#E7EFFB', opacity = 1): string {
  return (
    `<g transform="${transform}"${opacity < 1 ? ` opacity="${opacity}"` : ''}>` +
    `<path d="${CLOUD_PATH}" fill="${fill}"/>` +
    '</g>'
  );
}

/** Reparte `count` posiciones alrededor de `center` con una separación `gap`. */
function spread(count: number, center: number, gap: number): number[] {
  return Array.from({ length: count }, (_, index) =>
    Math.round(center + (index - (count - 1) / 2) * gap),
  );
}

function drops(xs: number[], y = 44, color = '#6EC1FF'): string {
  const lines = xs
    .map((x) => `<line x1="${x}" y1="${y}" x2="${x - 3}" y2="${y + 6}"/>`)
    .join('');
  return `<g class="wi-drops" stroke="${color}" stroke-width="4" stroke-linecap="round">${lines}</g>`;
}

function drizzleDots(xs: number[], y = 45): string {
  const circles = xs
    .map((x, index) => `<circle cx="${x}" cy="${y + (index % 2) * 3}" r="2.3"/>`)
    .join('');
  return `<g class="wi-drops wi-drizzle" fill="#7CC8FF">${circles}</g>`;
}

function flakes(points: Array<[number, number]>, scale = 1): string {
  const items = points
    .map(([x, y], index) => {
      const shape =
        '<line x1="-4" y1="0" x2="4" y2="0"/>' +
        '<line x1="-2" y1="-3.46" x2="2" y2="3.46"/>' +
        '<line x1="-2" y1="3.46" x2="2" y2="-3.46"/>';
      return `<g transform="translate(${x} ${y}) scale(${scale})"><g class="wi-flake" style="animation-delay:-${index * 0.9}s">${shape}</g></g>`;
    })
    .join('');
  return `<g class="wi-flakes" stroke="#EAF6FF" stroke-width="2.1" stroke-linecap="round">${items}</g>`;
}

function fogLines(): string {
  return (
    '<g class="wi-fog" stroke="#B9CDE8" stroke-width="3.6" stroke-linecap="round">' +
    '<line x1="12" y1="45" x2="52" y2="45"/>' +
    '<line x1="18" y1="51" x2="48" y2="51"/>' +
    '<line x1="13" y1="57" x2="41" y2="57"/>' +
    '</g>'
  );
}

const BOLT =
  '<path class="wi-bolt" d="M35.5 38 26 50.5h7.6L30.5 60 41 47.5h-7.8l3.3-9.5Z" fill="#FFD43B" stroke="#FFD43B" stroke-width="1.4" stroke-linejoin="round"/>';

/**
 * Genera el icono SVG del tiempo para un código WMO.
 * @param code Código meteorológico WMO.
 * @param isDay true si es de día en la ubicación (para sol/luna).
 */
export function weatherIcon(code: number, isDay: boolean, className = ''): string {
  const { kind } = describeWeather(code);
  const count = LIGHT_PRECIPITATION.has(code) ? 2 : HEAVY_PRECIPITATION.has(code) ? 4 : 3;

  // Sol o luna pequeños en la esquina superior izquierda (para nubes con claros).
  const sky = isDay
    ? `<g transform="translate(0 -2) scale(0.58)">${sunShape()}</g>`
    : `<g transform="translate(-3 -5) scale(0.64)">${moonShape(false)}</g>`;

  let body: string;
  switch (kind) {
    case 'clear':
      body = isDay ? sunShape() : moonShape();
      break;
    case 'partly-cloudy':
      body = sky + cloudShape('translate(9 11) scale(0.82)');
      break;
    case 'cloudy':
      body =
        cloudShape('translate(14 2) scale(0.72)', '#9FB4D4') +
        cloudShape('translate(3 10) scale(0.86)');
      break;
    case 'fog':
      body = cloudShape('translate(-1 -8) scale(0.95)', '#DCE8F8') + fogLines();
      break;
    case 'drizzle':
      body = cloudShape('translate(-1 -8) scale(0.95)') + drizzleDots(spread(count, 34, 11));
      break;
    case 'rain':
      body = cloudShape('translate(-1 -8) scale(0.95)') + drops(spread(count, 34, 12));
      break;
    case 'sleet':
      body =
        cloudShape('translate(-1 -8) scale(0.95)') +
        drops([22, 33], 44, '#8FE0FF') +
        flakes([[45, 48]], 0.9);
      break;
    case 'snow':
      body =
        cloudShape('translate(-1 -8) scale(0.95)') +
        flakes([[22, 47], [33, 52], [44, 46]], 0.95);
      break;
    case 'showers':
      body =
        sky +
        cloudShape('translate(10 9) scale(0.8)') +
        drops(spread(count, 41, 10), 50);
      break;
    case 'snow-showers':
      body =
        sky +
        cloudShape('translate(10 9) scale(0.8)') +
        flakes([[32, 53], [42, 56], [51, 52]], 0.85);
      break;
    case 'thunder':
      body = cloudShape('translate(-1 -10) scale(0.95)', '#C3D2E9') + BOLT;
      break;
  }

  return `<svg class="wi${className ? ` ${className}` : ''}" viewBox="0 0 64 64" aria-hidden="true" focusable="false">${body}</svg>`;
}
